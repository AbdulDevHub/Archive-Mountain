/**
 * A RISC-V (RV32IM) computer: 32 registers, 1 MB of memory and a processor that
 * fetches, decodes and runs one machine word at a time.
 *
 * It talks to the outside through the same system calls as RARS and CPUlator
 * (print, read, time, exit). When the program asks for input that has not been
 * given yet, run() stops with status "waiting" and carries on after feed().
 */
import { TEXT_BASE } from "./assembler.js"

const MEMORY_SIZE = 0x100000
const STACK_TOP = MEMORY_SIZE - 16
const [RA, SP, A0, A1, A7] = [1, 2, 10, 11, 17]

export class MachineFault extends Error {}

export class Machine {
  /** @param clock returns the milliseconds that seed the game's random numbers */
  constructor(program, clock = Date.now) {
    this.program = program
    this.clock = clock
    this.memory = new Uint8Array(MEMORY_SIZE)
    this.view = new DataView(this.memory.buffer)
    this.registers = new Int32Array(32)
    this.registers[SP] = STACK_TOP
    this.pc = program.entry
    this.textEnd = TEXT_BASE + program.words.length * 4
    program.words.forEach((word, i) => this.view.setUint32(TEXT_BASE + i * 4, word, true))
    this.memory.set(program.dataBytes, program.dataBase)
    this.heap = (program.dataBase + program.dataBytes.length + 3) & ~3

    this.status = "ready" // ready | waiting | exited
    this.wants = null // "number" or "character" while waiting
    this.input = []
    this.output = ""
    this.steps = 0
    /** How often each instruction ran; reset it to measure one move */
    this.hits = new Uint32Array(program.words.length)
    /** Called as (address, "call" | "return") when the program enters or leaves a function */
    this.onCall = null
  }

  feed(value) {
    this.input.push(value)
    if (this.status === "waiting") this.status = "ready"
  }

  /** Runs until the program waits for input or exits, or until `limit` steps have passed */
  run(limit = 50_000_000) {
    for (let i = 0; i < limit && this.status === "ready"; i++) this.step()
    return this.status
  }

  step() {
    const { registers: x, view, pc } = this
    if (pc < TEXT_BASE || pc >= this.textEnd || pc & 3) throw new MachineFault(`Jumped to ${hex(pc)}, which is not code`)
    const w = view.getInt32(pc, true)
    const rd = (w >>> 7) & 31
    const a = x[(w >>> 15) & 31]
    const b = x[(w >>> 20) & 31]
    const f3 = (w >>> 12) & 7
    let next = pc + 4
    let result = null

    switch (w & 0x7f) {
      case 0x33:
        result = w >>> 25 === 1 ? multiply(f3, a, b) : arithmetic(f3, a, b, w >>> 25 === 0x20)
        break
      case 0x13:
        result = arithmetic(f3, a, w >> 20, f3 === 5 && w >>> 25 === 0x20)
        break
      case 0x03:
        result = this.load(f3, a + (w >> 20))
        break
      case 0x23:
        this.store(f3, a + (((w >> 25) << 5) | rd), b)
        break
      case 0x63:
        if (compare(f3, a, b)) next = pc + (((w >> 31) << 12) | (((w >>> 7) & 1) << 11) | (((w >>> 25) & 63) << 5) | (((w >>> 8) & 15) << 1))
        break
      case 0x6f:
        result = next
        next = pc + (((w >> 31) << 20) | (((w >>> 12) & 255) << 12) | (((w >>> 20) & 1) << 11) | (((w >>> 21) & 1023) << 1))
        break
      case 0x67:
        result = next
        next = (a + (w >> 20)) & ~1
        break
      case 0x37:
        result = w & 0xfffff000
        break
      case 0x17:
        result = pc + (w & 0xfffff000)
        break
      case 0x73:
        if (!this.systemCall()) return // waiting: try this instruction again after feed()
        break
      default:
        throw new MachineFault(`Unknown machine word ${hex(w)} at ${hex(pc)}`)
    }

    if (result !== null && rd !== 0) x[rd] = result
    this.hits[(pc - TEXT_BASE) >> 2]++
    this.steps++
    this.pc = next
    if (this.onCall) {
      if ((w & 0xfff) === 0xef) this.onCall(next, "call") // jal ra, …
      else if (w === 0x8067) this.onCall(next, "return") // ret
    }
  }

  load(f3, address) {
    const { view } = this
    const size = 1 << (f3 & 3)
    this.check(address, size, 0)
    if (f3 === 0) return view.getInt8(address)
    if (f3 === 1) return view.getInt16(address, true)
    if (f3 === 2) return view.getInt32(address, true)
    if (f3 === 4) return view.getUint8(address)
    if (f3 === 5) return view.getUint16(address, true)
    throw new MachineFault(`Unknown load at ${hex(this.pc)}`)
  }

  store(f3, address, value) {
    const { view } = this
    this.check(address, 1 << f3, this.program.dataBase)
    if (f3 === 0) view.setInt8(address, value)
    else if (f3 === 1) view.setInt16(address, value, true)
    else if (f3 === 2) view.setInt32(address, value, true)
    else throw new MachineFault(`Unknown store at ${hex(this.pc)}`)
  }

  check(address, size, lowest) {
    if (address < Math.max(lowest, TEXT_BASE) || address + size > MEMORY_SIZE) throw new MachineFault(`Cannot reach address ${hex(address)} from ${hex(this.pc)}`)
    if (address % size) throw new MachineFault(`Address ${hex(address)} is not aligned to ${size} bytes`)
  }

  /** Returns false when the program has to wait for input */
  systemCall() {
    const { registers: x } = this
    switch (x[A7]) {
      case 1:
        this.output += x[A0]
        return true
      case 4:
        this.output += this.readString(x[A0])
        return true
      case 5:
      case 12: {
        const number = x[A7] === 5
        if (!this.input.length) {
          this.status = "waiting"
          this.wants = number ? "number" : "character"
          return false
        }
        const value = this.input.shift()
        this.wants = null
        this.output += number ? `${value}\n` : value // a terminal shows what you type
        x[A0] = number ? value : value.charCodeAt(0)
        return true
      }
      case 9: {
        const start = this.heap
        this.heap = (this.heap + x[A0] + 3) & ~3
        x[A0] = start
        return true
      }
      case 10:
        this.status = "exited"
        return true
      case 11:
        this.output += String.fromCharCode(x[A0] & 0xff)
        return true
      case 30: {
        const now = this.clock()
        x[A0] = now | 0
        x[A1] = Math.floor(now / 2 ** 32)
        return true
      }
      default:
        throw new MachineFault(`Unknown system call ${x[A7]}`)
    }
  }

  readString(address) {
    let end = address
    while (this.memory[end]) end++
    return new TextDecoder().decode(this.memory.subarray(address, end))
  }

  /** Reads `count` signed bytes (or words) stored at a label */
  read(label, count = 1, type = "byte") {
    return this.readAt(this.program.symbols.get(label).address, count, type)
  }

  readAt(address, count, type = "byte") {
    return Array.from({ length: count }, (_, i) => (type === "byte" ? this.view.getInt8(address + i) : this.view.getInt32(address + i * 4, true)))
  }

  /** An exact copy, used to replay a move slowly without touching the real game */
  clone() {
    const copy = new Machine(this.program, this.clock)
    copy.memory.set(this.memory)
    copy.registers.set(this.registers)
    copy.input = [...this.input]
    for (const key of ["pc", "heap", "status", "wants", "output", "steps"]) copy[key] = this[key]
    return copy
  }
}

function arithmetic(f3, a, b, alternate) {
  switch (f3) {
    case 0: return alternate ? (a - b) | 0 : (a + b) | 0
    case 1: return a << (b & 31)
    case 2: return a < b ? 1 : 0
    case 3: return a >>> 0 < b >>> 0 ? 1 : 0
    case 4: return a ^ b
    case 5: return alternate ? a >> (b & 31) : (a >>> (b & 31)) | 0
    case 6: return a | b
    default: return a & b
  }
}

function multiply(f3, a, b) {
  const [ua, ub] = [a >>> 0, b >>> 0]
  switch (f3) {
    case 0: return Math.imul(a, b)
    case 1: return Number((BigInt(a) * BigInt(b)) >> 32n)
    case 2: return Number((BigInt(a) * BigInt(ub)) >> 32n)
    case 3: return Number((BigInt(ua) * BigInt(ub)) >> 32n) | 0
    case 4: return b === 0 ? -1 : (a / b) | 0
    case 5: return b === 0 ? -1 : (ua / ub) | 0
    case 6: return b === 0 ? a : (a % b) | 0
    default: return b === 0 ? a : (ua % ub) | 0
  }
}

function compare(f3, a, b) {
  switch (f3) {
    case 0: return a === b
    case 1: return a !== b
    case 4: return a < b
    case 5: return a >= b
    case 6: return a >>> 0 < b >>> 0
    default: return a >>> 0 >= b >>> 0
  }
}

export const hex = (value) => `0x${(value >>> 0).toString(16).padStart(8, "0")}`
export { RA, SP }
