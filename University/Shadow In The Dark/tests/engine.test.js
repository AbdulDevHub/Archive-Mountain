import assert from "node:assert/strict"
import { test } from "node:test"
import { assemble, AssemblyError } from "../src/assembler.js"
import { Machine, MachineFault } from "../src/machine.js"

const run = (code, { input = [], data = "", clock } = {}) => {
  const machine = new Machine(assemble(`.data\n${data}\n.text\n_start:\n${code}\nli a7, 10\necall\n`), clock)
  input.forEach((value) => machine.feed(value))
  machine.run(100_000)
  return machine
}
const result = (code) => run(code).registers[10]

test("writes the machine words from the RISC-V manual", () => {
  const code = `_start:
    addi sp, sp, -16
    sw   ra, 12(sp)
    lb   t3, 1(t0)
    mul  t2, t2, t3
    remu a0, t2, t1
    slli t0, t0, 1
    beq  a0, a1, _start
    jal  _start
    ret
    ecall`
  assert.deepEqual([...assemble(code).words].map((w) => w.toString(16)), ["ff010113", "112623", "128e03", "3c383b3", "263f533", "129293", "feb504e3", "fe5ff0ef", "8067", "73"])
})

test("li and la reach any value or address", () => {
  for (const value of [0, -1, 2047, 2048, -2048, -2049, 4096, 0x7fffffff, 0x7ffffffe, -0x80000000]) assert.equal(result(`li a0, ${value}`), value)
  assert.equal(run("la t0, n\nlw a0, 0(t0)", { data: ".space 3000\n.align 2\nn: .word -77" }).registers[10], -77)
})

test("does arithmetic the way the processor manual says", () => {
  const cases = [
    ["li t0, -7\nli t1, 2\ndiv a0, t0, t1", -3],
    ["li t0, -7\nli t1, 2\nrem a0, t0, t1", -1],
    ["li t0, -7\nli t1, 0\ndivu a0, t0, t1", -1],
    ["li t0, -7\nli t1, 0\nrem a0, t0, t1", -7],
    ["li t0, -2147483648\nli t1, -1\ndiv a0, t0, t1", -2147483648],
    ["li t0, -1\nli t1, -1\nmulhu a0, t0, t1", -2],
    ["li t0, -1\nli t1, -1\nmulh a0, t0, t1", 0],
    ["li t0, -8\nsrai a0, t0, 1", -4],
    ["li t0, -8\nsrli a0, t0, 1", 0x7ffffffc],
    ["li t0, -1\nli t1, 1\nsltu a0, t0, t1", 0],
    ["li t0, 5\nadd zero, t0, t0\nmv a0, zero", 0],
  ]
  for (const [code, expected] of cases) assert.equal(result(code), expected, code)
})

test("strings may hold comment marks, commas and escapes", () => {
  assert.equal(run("la a0, s\nli a7, 4\necall", { data: 's: .string "a, # b\\n\\"c\\"" # real comment' }).output, 'a, # b\n"c"')
})

test("stops for input and carries on where it was", () => {
  const machine = run("li a7, 5\necall\nmv s0, a0\nli a7, 12\necall\nadd a0, a0, s0")
  assert.deepEqual([machine.status, machine.wants], ["waiting", "number"])
  machine.feed(5)
  assert.deepEqual([machine.run(), machine.wants], ["waiting", "character"])
  machine.feed("a")
  assert.equal(machine.run(), "exited")
  assert.equal(machine.registers[10], 102)
})

test("a copy can run on without changing the original", () => {
  const machine = run("li a7, 5\necall\nla t0, n\nsw a0, 0(t0)", { data: "n: .word 1" })
  const copy = machine.clone()
  copy.feed(9)
  copy.run()
  assert.deepEqual([copy.read("n", 1, "word"), machine.read("n", 1, "word"), machine.status], [[9], [1], "waiting"])
})

test("reports mistakes instead of running on", () => {
  assert.throws(() => assemble("_start:\n  jump away"), (error) => error instanceof AssemblyError && error.line === 2)
  assert.throws(() => assemble("_start:\n  j nowhere"), /nothing is called "nowhere"/)
  assert.throws(() => assemble("_start:\n  addi a0, a0, 5000"), /does not fit/)
  assert.throws(() => run("li t0, 0\nlw a0, 0(t0)"), MachineFault)
  assert.throws(() => run("la t0, _start\nsw zero, 0(t0)"), MachineFault, "a program cannot write over its own code")
})
