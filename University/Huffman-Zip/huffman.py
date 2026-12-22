"""Huffman Zip: make files smaller with a Huffman tree, and restore them exactly.

    python huffman.py zip notes.txt          writes notes.txt.huf
    python huffman.py unzip notes.txt.huf    writes notes.txt again
    python huffman.py codes notes.txt        shows the code each byte gets

The web page in this folder reads and writes the same files. FORMAT.md describes them.
Needs Python 3.10 or newer and nothing else.
"""

import argparse
import heapq
import re
import struct
import sys
import zlib
from collections import Counter
from pathlib import Path

MAGIC = b"HUF1"
STORED, PACKED = 0, 1
CHUNK = 1 << 16


class BadFile(Exception):
    """The .huf file is damaged, or isn't one."""


def code_lengths(counts: dict[int, int]) -> dict[int, int]:
    """How many bits each byte value gets: few for common values, more for rare ones.

    The two rarest groups are joined again and again until one is left. Every join puts its members
    one step deeper in the tree, which is one more bit. Ties go to the older group, so that the web
    page builds exactly the same tree.
    """
    if len(counts) == 1:
        return dict.fromkeys(counts, 1)
    heap = [(count, value, [value]) for value, count in counts.items()]
    heapq.heapify(heap)
    lengths = dict.fromkeys(counts, 0)
    for age in range(256, 255 + len(counts)):
        count_a, _, a = heapq.heappop(heap)
        count_b, _, b = heapq.heappop(heap)
        members = a + b
        for value in members:
            lengths[value] += 1
        heapq.heappush(heap, (count_a + count_b, age, members))
    return lengths


def codes_from(lengths: dict[int, int]) -> dict[int, str]:
    """Canonical codes: counting upwards, shortest first. The lengths alone are enough to rebuild them."""
    codes, code, previous = {}, 0, 0
    for value, length in sorted(lengths.items(), key=lambda item: (item[1], item[0])):
        code <<= length - previous
        codes[value] = f"{code:0{length}b}"
        code, previous = code + 1, length
    return codes


def pack(data: bytes, codes: dict[int, str]) -> bytes:
    table = [codes.get(value, "") for value in range(256)]
    out, rest = bytearray(), ""
    for start in range(0, len(data), CHUNK):
        bits = rest + "".join([table[value] for value in data[start : start + CHUNK]])
        whole = len(bits) // 8 * 8
        if whole:
            out += int(bits[:whole], 2).to_bytes(whole // 8, "big")
        rest = bits[whole:]
    if rest:
        out.append(int(rest.ljust(8, "0"), 2))
    return bytes(out)


def unpack(packed: bytes, codes: dict[int, str], size: int) -> bytes:
    """Walks the tree bit by bit, but remembers what each byte did from each place in the tree."""
    value_of = {code: value for value, code in codes.items()}
    inner = {code[:end] for code in value_of for end in range(len(code))}
    seen: dict[tuple[str, int], tuple[bytes, str]] = {}
    out, place = bytearray(), ""
    for byte in packed:
        step = seen.get((place, byte))
        if step is None:
            found, at = bytearray(), place
            for bit in f"{byte:08b}":
                at += bit
                if at in value_of:
                    found.append(value_of[at])
                    at = ""
                elif at not in inner:  # only possible when the file has a single byte value
                    at = ""
            step = seen[place, byte] = (bytes(found), at)
        out += step[0]
        place = step[1]
    return bytes(out[:size])


def compress(data: bytes, name: str = "") -> bytes:
    label = Path(name).name.encode()[:255]
    label = label.decode(errors="ignore").encode()  # don't cut a letter in half
    header = struct.pack("<QIB", len(data), zlib.crc32(data), len(label)) + label
    if data:
        lengths = code_lengths(Counter(data))
        present = sum(1 << value for value in lengths).to_bytes(32, "little")
        table = present + bytes(lengths[value] for value in sorted(lengths))
        packed = pack(data, codes_from(lengths))
        if len(table) + len(packed) < len(data):
            return MAGIC + bytes([PACKED]) + header + table + packed
    return MAGIC + bytes([STORED]) + header + data


def decompress(blob: bytes) -> tuple[str, bytes]:
    """Returns the original name and contents. Raises BadFile if anything doesn't add up."""
    if blob[:4] != MAGIC:
        raise BadFile("this isn't a .huf file")
    try:
        method = blob[4]
        size, checksum, name_size = struct.unpack_from("<QIB", blob, 5)
        at = 18 + name_size
        name = blob[18:at].decode()
        if method == STORED:
            data = blob[at:]
        elif method == PACKED:
            present = int.from_bytes(blob[at : at + 32], "little")
            values = [value for value in range(256) if present >> value & 1]
            at += 32
            lengths = dict(zip(values, blob[at : at + len(values)], strict=True))
            at += len(values)
            check_lengths(lengths)
            if size > 8 * (len(blob) - at):
                raise BadFile("the file is cut short")
            data = unpack(blob[at:], codes_from(lengths), size)
        else:
            raise BadFile("it was made by a newer version")
    except (struct.error, IndexError, ValueError) as error:
        raise BadFile("the file is damaged") from error
    if len(data) != size or zlib.crc32(data) != checksum:
        raise BadFile("the file is damaged")
    return name, data


def check_lengths(lengths: dict[int, int]) -> None:
    """The codes must fill the tree exactly: 1/2 per 1-bit code, 1/4 per 2-bit code, and so on."""
    if list(lengths.values()) == [1]:
        return
    if not lengths or min(lengths.values()) == 0 or sum(1 << (255 - n) for n in lengths.values()) != 1 << 255:
        raise BadFile("the file is damaged")


def show(value: int) -> str:
    names = {9: "tab", 10: "new line", 13: "return", 32: "space"}
    return names.get(value) or (chr(value) if 33 <= value < 127 else f"byte {value}")


def write(path: Path, data: bytes, force: bool) -> None:
    if path.exists() and not force:
        raise SystemExit(f"{path} already exists. Use --force to replace it, or -o to pick another name.")
    try:
        path.write_bytes(data)
    except OSError as error:
        raise SystemExit(f"Can't write {path}: {error.strerror}") from error


def main() -> None:
    parser = argparse.ArgumentParser(description="Make files smaller with a Huffman tree, and restore them exactly.")
    commands = parser.add_subparsers(dest="command", required=True)
    for name, text in [("zip", "make a file smaller"), ("unzip", "restore a .huf file"), ("codes", "show the code each byte gets")]:
        command = commands.add_parser(name, help=text)
        command.add_argument("file", type=Path)
        if name != "codes":
            command.add_argument("-o", "--output", type=Path, help="where to write the result")
            command.add_argument("-f", "--force", action="store_true", help="replace the file if it exists")
    args = parser.parse_args()

    try:
        data = args.file.read_bytes()
    except OSError as error:
        raise SystemExit(f"Can't read {args.file}: {error.strerror}") from error

    if args.command == "zip":
        out = args.output or args.file.with_name(args.file.name + ".huf")
        blob = compress(data, args.file.name)
        write(out, blob, args.force)
        change = f", {1 - len(blob) / len(data):.0%} smaller" if len(blob) < len(data) else ". This file was already as small as it gets"
        print(f"{out}: {len(data):,} bytes became {len(blob):,}{change}")
    elif args.command == "unzip":
        try:
            name, original = decompress(data)
        except BadFile as error:
            raise SystemExit(f"Can't open {args.file}: {error}.") from error
        # Only the last part of the stored name counts, so a file can't write outside this folder.
        # Windows doesn't allow some of the characters that other systems do
        name = re.sub(r'[<>:"|?*\x00-\x1f]', "_", re.split(r"[\\/]", name)[-1])
        out = args.output or args.file.with_name(name if name.strip(". ") else args.file.stem or "restored")
        write(out, original, args.force)
        print(f"{out}: restored {len(original):,} bytes")
    else:
        counts = Counter(data)
        codes = codes_from(code_lengths(counts)) if counts else {}
        for value, code in sorted(codes.items(), key=lambda item: (len(item[1]), item[1])):
            print(f"{show(value):>10}  {counts[value]:>10,}  {code}")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
