# The .huf File

Numbers are little-endian. Bits in the packed data run from the highest bit of each byte to the lowest.

| Bytes | What they hold |
| --- | --- |
| 4 | `HUF1` |
| 1 | `1` if the data is packed, `0` if it is stored as it was (packing would have made it bigger) |
| 8 | Size of the original file |
| 4 | CRC-32 of the original file |
| 1 | Length of the name, then the name itself in UTF-8 |

Packed files continue with:

| Bytes | What they hold |
| --- | --- |
| 32 | One bit for each byte value from 0 to 255: does it occur in the file? |
| 1 each | The code length of every value that occurs, in order |
| The rest | The codes, one after another, padded with zeros |

The codes themselves aren't in the file. They are canonical: sort the values by code length and then by value, and count upwards, adding a zero whenever the length grows.
