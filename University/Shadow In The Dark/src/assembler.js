/**
 * A two-pass RISC-V (RV32IM) assembler.
 *
 * Turns the text of a .s file into the same 32-bit machine words a real
 * assembler produces, plus a map from every instruction back to its source line
 * so the page can show which lines are running.
 */

export const TEXT_BASE = 0x1000
const PAGE = 0x1000

const REGISTER_NAMES = [
  "zero", "ra", "sp", "gp", "tp", "t0", "t1", "t2", "s0", "s1", "a0", "a1", "a2", "a3", "a4", "a5",
  "a6", "a7", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "s9", "s10", "s11", "t3", "t4", "t5", "t6",
]
const REGISTERS = new Map(REGISTER_NAMES.flatMap((name, i) => [[name, i], [`x${i}`, i]]))
REGISTERS.set("fp", 8)

// name: [funct3, funct7]
const R_TYPE = {
  add: [0, 0], sub: [0, 0x20], sll: [1, 0], slt: [2, 0], sltu: [3, 0], xor: [4, 0], srl: [5, 0], sra: [5, 0x20], or: [6, 0], and: [7, 0],
  mul: [0, 1], mulh: [1, 1], mulhsu: [2, 1], mulhu: [3, 1], div: [4, 1], divu: [5, 1], rem: [6, 1], remu: [7, 1],
}
const I_TYPE = { addi: 0, slti: 2, sltiu: 3, xori: 4, ori: 6, andi: 7 }
const SHIFTS = { slli: [1, 0], srli: [5, 0], srai: [5, 0x20] }
const LOADS = { lb: 0, lh: 1, lw: 2, lbu: 4, lhu: 5 }
const STORES = { sb: 0, sh: 1, sw: 2 }
const BRANCHES = { beq: 0, bne: 1, blt: 4, bge: 5, bltu: 6, bgeu: 7 }

// Shorthand instructions, written out as the real ones they stand for
const SHORTHAND = {
  nop: () => [["addi", "zero", "zero", "0"]],
  mv: (rd, rs) => [["addi", rd, rs, "0"]],
  not: (rd, rs) => [["xori", rd, rs, "-1"]],
  neg: (rd, rs) => [["sub", rd, "zero", rs]],
  j: (label) => [["jal", "zero", label]],
  jr: (rs) => [["jalr", "zero", rs, "0"]],
  ret: () => [["jalr", "zero", "ra", "0"]],
  beqz: (rs, label) => [["beq", rs, "zero", label]],
  bnez: (rs, label) => [["bne", rs, "zero", label]],
  bgez: (rs, label) => [["bge", rs, "zero", label]],
  bltz: (rs, label) => [["blt", rs, "zero", label]],
  blez: (rs, label) => [["bge", "zero", rs, label]],
  bgtz: (rs, label) => [["blt", "zero", rs, label]],
  bgt: (a, b, label) => [["blt", b, a, label]],
  ble: (a, b, label) => [["bge", b, a, label]],
  bgtu: (a, b, label) => [["bltu", b, a, label]],
  bleu: (a, b, label) => [["bgeu", b, a, label]],
}

const ESCAPES = { n: "\n", t: "\t", r: "\r", 0: "\0", "\\": "\\", '"': '"', "'": "'" }

export class AssemblyError extends Error {
  constructor(message, line) {
    super(`Line ${line}: ${message}`)
    this.line = line
  }
}

/** Splits a line at `separator`, ignoring anything inside double quotes */
function splitOutsideQuotes(text, separator) {
  const parts = [""]
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted && c === "\\") {
      parts[parts.length - 1] += c + (text[++i] ?? "")
      continue
    }
    if (c === '"') quoted = !quoted
    if (c === separator && !quoted) parts.push("")
    else parts[parts.length - 1] += c
  }
  return parts
}

function parseString(text, line) {
  const match = /^"((?:[^"\\]|\\.)*)"$/.exec(text)
  if (!match) throw new AssemblyError(`expected a quoted string, got ${text}`, line)
  return match[1].replace(/\\(.)/g, (_, c) => ESCAPES[c] ?? c)
}

function parseNumber(text, line) {
  const char = /^'(\\?.)'$/.exec(text)
  if (char) return char[1].length === 2 ? ESCAPES[char[1][1]].charCodeAt(0) : char[1].charCodeAt(0)
  if (!/^[-+]?(0x[0-9a-f]+|\d+)$/i.test(text ?? "")) throw new AssemblyError(`expected a number, got ${text}`, line)
  const negative = text.startsWith("-")
  const value = Number(text.replace(/^[-+]/, ""))
  return negative ? -value : value
}

/** Splits a 32-bit value into the parts lui/auipc and addi add back together */
function splitHighLow(value) {
  const low = (value << 20) >> 20
  return [((value - low) >>> 12) & 0xfffff, low]
}

export function assemble(source) {
  const symbols = new Map()
  const instructions = [] // { address, line, op, args }
  const data = [] // { offset, line, bytes } or { offset, line, word: label }
  const calls = new Set()
  let section = "text"
  let textSize = 0
  let dataSize = 0

  const define = (name, line) => {
    if (symbols.has(name)) throw new AssemblyError(`"${name}" is defined twice`, line)
    symbols.set(name, { section, offset: section === "text" ? textSize : dataSize, line })
  }
  const emit = (line, op, ...args) => {
    instructions.push({ address: TEXT_BASE + textSize, line, op, args })
    textSize += 4
  }
  const emitData = (line, bytes) => {
    data.push({ offset: dataSize, line, bytes })
    dataSize += bytes.length
  }

  // Pass 1: read every line, expand shorthand and give each label an address
  source.split(/\r?\n/).forEach((raw, index) => {
    const line = index + 1
    let text = splitOutsideQuotes(raw, "#")[0].trim()
    for (let label; (label = /^([A-Za-z_.$][\w.$]*):\s*/.exec(text)); text = text.slice(label[0].length)) define(label[1], line)
    if (!text) return
    const [, op, rest] = /^(\S+)\s*(.*)$/s.exec(text)
    const args = rest ? splitOutsideQuotes(rest, ",").map((a) => a.trim()) : []

    if (op.startsWith(".")) return directive(op, args, line)
    if (section !== "text") throw new AssemblyError(`"${op}" is code, but this is the data section`, line)

    if (op === "li") {
      const value = parseNumber(args[1], line) | 0
      const [high, low] = splitHighLow(value)
      if (value >= -2048 && value <= 2047) return emit(line, "addi", args[0], "zero", String(value))
      emit(line, "lui", args[0], String(high))
      if (low) emit(line, "addi", args[0], args[0], String(low))
      return
    }
    if (op === "la") {
      emit(line, "auipc", args[0], { high: args[1] })
      return emit(line, "addi", args[0], args[0], { low: args[1] })
    }
    if (op === "call" || (op === "jal" && args.length === 1)) {
      calls.add(args[0])
      return emit(line, "jal", "ra", args[0])
    }
    if (SHORTHAND[op]) {
      if (args.length !== SHORTHAND[op].length) throw new AssemblyError(`"${op}" needs ${SHORTHAND[op].length} operands`, line)
      return SHORTHAND[op](...args).forEach((real) => emit(line, ...real))
    }
    emit(line, op, ...args)
  })

  function directive(op, args, line) {
    if (op === ".text" || op === ".data") section = op.slice(1)
    else if (op === ".globl" || op === ".global") return
    else if (section !== "data") throw new AssemblyError(`"${op}" belongs in the data section`, line)
    else if (op === ".align") while (dataSize % 2 ** parseNumber(args[0], line)) dataSize++
    else if (op === ".space") dataSize += parseNumber(args[0], line)
    else if (op === ".byte") emitData(line, args.map((a) => parseNumber(a, line) & 0xff))
    else if (op === ".string" || op === ".asciz") emitData(line, [...new TextEncoder().encode(parseString(args.join(","), line)), 0])
    else if (op === ".word")
      emitData(line, args.flatMap((a) => {
        const v = parseNumber(a, line)
        return [v & 0xff, (v >> 8) & 0xff, (v >> 16) & 0xff, (v >> 24) & 0xff]
      }))
    else throw new AssemblyError(`unknown directive ${op}`, line)
  }

  const dataBase = TEXT_BASE + Math.ceil(textSize / PAGE) * PAGE
  const addressOf = (name, line) => {
    const symbol = symbols.get(name)
    if (!symbol) throw new AssemblyError(`nothing is called "${name}"`, line)
    return (symbol.section === "text" ? TEXT_BASE : dataBase) + symbol.offset
  }

  // Pass 2: every address is known, so write the machine words
  const words = new Uint32Array(instructions.length)
  const lines = new Uint32Array(instructions.length)
  instructions.forEach((instruction, i) => {
    words[i] = encode(instruction, addressOf)
    lines[i] = instruction.line
  })

  const dataBytes = new Uint8Array(dataSize)
  for (const { offset, bytes } of data) dataBytes.set(bytes, offset)

  return {
    words,
    lines,
    dataBytes,
    dataBase,
    symbols: new Map([...symbols].map(([name, s]) => [name, { address: addressOf(name), line: s.line, section: s.section }])),
    /** Labels that are called with jal, by address: the program's functions */
    functions: new Map([...calls, "_start"].map((name) => [addressOf(name), name])),
    entry: addressOf("_start"),
  }
}

function encode({ address, line, op, args }, addressOf) {
  const fail = (message) => {
    throw new AssemblyError(message, line)
  }
  const reg = (i) => REGISTERS.get(args[i]) ?? fail(`"${args[i]}" is not a register`)
  const imm = (value, bits) => {
    if (value < -(2 ** (bits - 1)) || value >= 2 ** (bits - 1)) fail(`${value} does not fit in ${bits} bits`)
    return value
  }
  // The auipc of a `la` is always the instruction just before its addi
  const number = (i) => {
    const arg = args[i]
    if (arg?.high) return splitHighLow(addressOf(arg.high, line) - address)[0]
    if (arg?.low) return splitHighLow(addressOf(arg.low, line) - (address - 4))[1]
    return parseNumber(arg, line)
  }
  const memory = (i) => {
    const match = /^(.*)\((\w+)\)$/.exec(args[i] ?? "")
    if (!match) fail(`expected offset(register), got ${args[i]}`)
    return [imm(parseNumber(match[1].trim() || "0", line), 12), REGISTERS.get(match[2]) ?? fail(`"${match[2]}" is not a register`)]
  }
  const jump = (i, bits) => imm(addressOf(args[i], line) - address, bits)
  const operands = (count) => args.length === count || fail(`"${op}" needs ${count} operands, got ${args.length}`)

  if (op === "ecall") return 0x73
  if (R_TYPE[op]) {
    operands(3)
    const [f3, f7] = R_TYPE[op]
    return word(f7 << 25 | reg(2) << 20 | reg(1) << 15 | f3 << 12 | reg(0) << 7 | 0x33)
  }
  if (op in I_TYPE) {
    operands(3)
    return word(imm(number(2), 12) << 20 | reg(1) << 15 | I_TYPE[op] << 12 | reg(0) << 7 | 0x13)
  }
  if (SHIFTS[op]) {
    operands(3)
    const [f3, f7] = SHIFTS[op]
    const amount = number(2)
    if (amount < 0 || amount > 31) fail(`cannot shift by ${amount}`)
    return word(f7 << 25 | amount << 20 | reg(1) << 15 | f3 << 12 | reg(0) << 7 | 0x13)
  }
  if (op in LOADS) {
    operands(2)
    const [offset, base] = memory(1)
    return word(offset << 20 | base << 15 | LOADS[op] << 12 | reg(0) << 7 | 0x03)
  }
  if (op in STORES) {
    operands(2)
    const [offset, base] = memory(1)
    return word((offset >> 5) << 25 | reg(0) << 20 | base << 15 | STORES[op] << 12 | (offset & 31) << 7 | 0x23)
  }
  if (op in BRANCHES) {
    operands(3)
    const o = jump(2, 13)
    return word(((o >> 12) & 1) << 31 | ((o >> 5) & 63) << 25 | reg(1) << 20 | reg(0) << 15 | BRANCHES[op] << 12 | ((o >> 1) & 15) << 8 | ((o >> 11) & 1) << 7 | 0x63)
  }
  if (op === "jal") {
    operands(2)
    const o = jump(1, 21)
    return word(((o >> 20) & 1) << 31 | ((o >> 1) & 1023) << 21 | ((o >> 11) & 1) << 20 | ((o >> 12) & 255) << 12 | reg(0) << 7 | 0x6f)
  }
  if (op === "jalr") {
    operands(3)
    return word(imm(number(2), 12) << 20 | reg(1) << 15 | reg(0) << 7 | 0x67)
  }
  if (op === "lui" || op === "auipc") {
    operands(2)
    return word(number(1) << 12 | reg(0) << 7 | (op === "lui" ? 0x37 : 0x17))
  }
  return fail(`unknown instruction "${op}"`)
}

const word = (bits) => bits >>> 0

export { REGISTER_NAMES }
