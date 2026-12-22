# ========================================
# SHADOW IN THE DARK
# ========================================
# A game where you must light candles while avoiding shadow monsters
#
# SYMBOLS:
#   . = floor
#   # = wall
#   @ = character
#   M = match (unlit)
#   C = candle (unlit)
#   * = candle (lit)
#   S = shadow monster
#
# CONTROLS:
#   w = move up
#   s = move down
#   a = move left
#   d = move right
#   u = undo last move
#   r = restart game
#   q = quit game
#
# RANDOM NUMBER GENERATOR:
#   Lehmer generator, the "minimal standard" from the paper below
#   Formula: X(n+1) = (a * X(n)) mod m
#   Parameters: a = 16807, m = 2^31 - 1 (c = 0)
#   Reference: Park, S. K., & Miller, K. W. (1988). 
#   "Random number generators: good ones are hard to find."
#   Communications of the ACM, 31(10), 1192-1203.
#   Available at: https://dl.acm.org/doi/10.1145/63039.63042
#
# ========================================
# ENHANCEMENTS IMPLEMENTED
# ========================================
#
# ENHANCEMENT 1: UNLIMITED UNDO FUNCTIONALITY
# --------------------------------------------
# Location: Labels: push_state, pop_state
#           Data: undo_stack_base
#           Integration: game_loop (valid_input saves, undo_move restores)
#
# Implementation Details:
# - States are saved on the program stack, so undo is limited only by memory
# - Each state stores 8 bytes: character position (2), shadow position (2), 
#   fear factor (1), hasMatch flag (1), candleLit flag (1), padding (1)
# - valid_input makes room with "addi sp, sp, -8" and push_state fills it in
# - A blocked move gives its 8 bytes straight back, since nothing changed
# - undo_move restores the newest state and releases it with "addi sp, sp, 8"
# - undo_stack_base remembers where the states begin: when sp is back there,
#   there is nothing left to undo
# - A new turn or a restart sets sp to undo_stack_base, dropping every state
# - Undoing restores: character position, shadow position, fear level, 
#   match pickup status, and candle lit status
#
# ENHANCEMENT 2: MULTIPLAYER COMPETITIVE MODE
# --------------------------------------------
# Location: Data structures: num_players, current_player, player_scores_ptr, player_ids_ptr,
#           init_character, init_match, init_candle, init_shadow
#           Labels: get_num_players, init_player_data, show_leaderboard, 
#           wait_for_enter, reset_to_initial_map
#           Main multiplayer loop: _start section after initialization
#
# Implementation Details:
# - Prompts for number of players (minimum 1, no maximum limit)
# - Two arrays sized at runtime on the program stack, released when the game ends:
#   * player_scores_ptr: Stores final fear gauge for each player (1 byte each)
#   * player_ids_ptr: Tracks original player numbers after sorting (4 bytes each)
# - Each player plays the SAME map using reset_to_initial_map which restores 
#   initial positions saved during init_game (init_character, init_match, init_candle, init_shadow)
# - Turn-based system with current_player counter tracking whose turn it is
# - After all players finish, scores are sorted using bubble sort algorithm
# - Leaderboard displays rankings with original player IDs preserved through parallel array sorting
# - Tie detection: Counts players with identical lowest fear score
# - Winner announcement or tie message displayed accordingly with all tied players listed
# - Player transition handled with wait_for_enter to allow player switching between turns
#
# Key Design Decisions:
# - Word alignment ensured for player data structures (.align 2 directives)
# - Initial map positions saved separately (init_character, init_match, etc.) 
#   to enable identical map replay for fairness
# - Bubble sort maintains player ID pairing during sorting for correct attribution
# - Fear gauge is the scoring metric (lower is better)
#
# ========================================

.data
gridsize: .byte 8, 8
character: .byte 0, 0
match: .byte 0, 0
candle: .byte 0, 0
shadowMonster: .byte 0, 0
fearFactor: .byte 0
hasMatch: .byte 0        # 1 if character has picked up match
candleLit: .byte 0       # 1 if candle is lit

# Multiplayer data (word-aligned)
    .align 2             # Ensure word alignment
num_players: .word 0     # Changed to word to support unlimited players
current_player: .word 0  # Changed to word, 0-indexed

# Store initial positions for map reset
    .align 2             # Ensure alignment before next section
init_character: .byte 0, 0
init_match: .byte 0, 0
init_candle: .byte 0, 0
init_shadow: .byte 0, 0

# Arrays for unlimited players (allocated at runtime on the program stack)
    .align 2             # Ensure word alignment
player_scores_ptr: .word 0      # Pointer to the scores array
player_ids_ptr: .word 0         # Pointer to player ID array (for tracking after sorting)

    .align 2             # Ensures seed is word-aligned
seed: .word 12345        # seed for random number generator

# Where the saved undo states begin on the program stack (they grow downward)
    .align 2
undo_stack_base: .word 0

# Strings for messages
msg_fear: .string "\n>>> Fear increased! Fear gauge: "
msg_game_over: .string "\n>>> GAME OVER! Fear reached 100. The shadows consumed you...\n"
msg_match_pickup: .string "\n>>> You picked up a match!\n"
msg_candle_lit: .string "\n>>> You lit the candle! You survived the night!\n"
msg_need_match: .string "\n>>> You need a match to light the candle!\n"
msg_invalid_move: .string "\n>>> Invalid move! Can't move there.\n"
msg_invalid_input: .string "\n>>> Invalid input! Use w/a/s/d to move, u to undo, r to restart, or q to quit.\n"
msg_welcome: .string "=== SHADOW IN THE DARK ===\n\nThe power is out and something moves in the darkness.\nFind a match, light the candle, and keep the shadows at bay.\nIf your fear reaches 100, it's over...\n\nCompete with friends to see who can survive with the lowest fear!\n\nSymbols:\n  @ = You    M = Match    C = Candle    S = Shadow Monster\n  . = Floor  # = Wall     * = Lit Candle\n\nControls: w/a/s/d to move, u to undo, r to restart, q to quit\n\n"
msg_restart: .string "\n>>> Game restarted!\n\n"
msg_goodbye: .string "\n----------------------------------------------------\n>>> THANKS FOR PLAYING. STAY SAFE IN THE DARK...\n----------------------------------------------------\n"
msg_input_prompt: .string "Enter move: "
msg_ask_width: .string "Enter board width (minimum 5): "
msg_ask_height: .string "Enter board height (minimum 5): "
msg_invalid_size: .string "Invalid size! Boards smaller than 5 are unplayable. Please try again.\n"
msg_too_big: .string "Invalid size! Boards larger than 99 do not fit the screen. Please try again.\n"
msg_undo_success: .string "\n>>> Undo successful!\n"
msg_undo_empty: .string "\n>>> Nothing to undo!\n"
msg_ask_players: .string "Enter number of players (1 or more): "
msg_invalid_players: .string "Invalid number! Please enter 1 or more.\n"
msg_player_turn: .string "\n========================================\n>>> PLAYER "
msg_turn_suffix: .string "'S TURN\n========================================\n"
msg_player_finished: .string "\n>>> Player "
msg_finished_fear: .string " finished with fear: "
msg_press_enter: .string "\nPress ENTER for next player..."
msg_leaderboard: .string "\n\n========================================\n           FINAL LEADERBOARD\n========================================\n"
msg_rank: .string "\n"
msg_rank_player: .string ". Player "
msg_rank_fear: .string " => Fear: "
msg_winner: .string "\n>>> WINNER: Player "
msg_winner_fear: .string " with "
msg_winner_suffix: .string " fear!\n========================================\n"
newline: .string "\n"
msg_no_winner: .string "\n>>> NO WINNER: The shadows took everyone!\n========================================\n"
msg_tie: .string "\n>>> TIE: Player "
msg_tie_separator: .string " & "
msg_tie_fear: .string " with "

.text
.globl _start

# ========================================
# RAND: Lehmer random number generator (Park & Miller)
# a0 = max value (exclusive)
# returns a0 in [0, max)
# ========================================
rand:
    addi sp, sp, -16
    sw   t0, 0(sp)
    sw   t1, 4(sp)
    sw   t2, 8(sp)
    sw   t3, 12(sp)

    mv   t1, a0          # save max
    la   t0, seed
    lw   t2, 0(t0)       # load seed

    # seed * 16807 needs up to 46 bits, so keep both halves
    li   t3, 16807
    mulhu t0, t2, t3     # upper 32 bits
    mul  t2, t2, t3      # lower 32 bits

    # x mod (2^31 - 1) = (x >> 31) + (x & (2^31 - 1)), minus the modulus if too big
    slli t0, t0, 1
    srli t3, t2, 31
    or   t0, t0, t3      # t0 = x >> 31
    li   t3, 0x7fffffff
    and  t2, t2, t3      # t2 = x & (2^31 - 1)
    add  t2, t2, t0
    bltu t2, t3, rand_store
    sub  t2, t2, t3
rand_store:
    la   t0, seed
    sw   t2, 0(t0)       # store new seed
    remu a0, t2, t1      # a0 = seed % max

    lw   t3, 12(sp)
    lw   t2, 8(sp)
    lw   t1, 4(sp)
    lw   t0, 0(sp)
    addi sp, sp, 16
    ret

# ========================================
# PUSH_STATE: Save the current game state
# Input: a0 = address of 8 free bytes on the program stack
# ========================================
push_state:
    addi sp, sp, -16
    sw t1, 4(sp)
    sw t2, 8(sp)
    sw t3, 12(sp)
    
    mv t1, a0
    
    la t2, character
    lb t3, 0(t2)
    sb t3, 0(t1)
    lb t3, 1(t2)
    sb t3, 1(t1)
    
    la t2, shadowMonster
    lb t3, 0(t2)
    sb t3, 2(t1)
    lb t3, 1(t2)
    sb t3, 3(t1)
    
    la t2, fearFactor
    lb t3, 0(t2)
    sb t3, 4(t1)
    
    la t2, hasMatch
    lb t3, 0(t2)
    sb t3, 5(t1)
    
    la t2, candleLit
    lb t3, 0(t2)
    sb t3, 6(t1)
    
    sb zero, 7(t1)
    
    lw t3, 12(sp)
    lw t2, 8(sp)
    lw t1, 4(sp)
    addi sp, sp, 16
    ret

# ========================================
# POP_STATE: Restore a saved game state
# Input: a0 = address of the state on the program stack
# ========================================
pop_state:
    addi sp, sp, -16
    sw t1, 4(sp)
    sw t2, 8(sp)
    sw t3, 12(sp)
    
    mv t1, a0
    
    lb t3, 0(t1)
    la t2, character
    sb t3, 0(t2)
    
    lb t3, 1(t1)
    sb t3, 1(t2)
    
    lb t3, 2(t1)
    la t2, shadowMonster
    sb t3, 0(t2)
    
    lb t3, 3(t1)
    sb t3, 1(t2)
    
    lb t3, 4(t1)
    la t2, fearFactor
    sb t3, 0(t2)
    
    lb t3, 5(t1)
    la t2, hasMatch
    sb t3, 0(t2)
    
    lb t3, 6(t1)
    la t2, candleLit
    sb t3, 0(t2)
    
    lw t3, 12(sp)
    lw t2, 8(sp)
    lw t1, 4(sp)
    addi sp, sp, 16
    ret

# ========================================
# GET_CELL_CHAR: Get the character for a cell
# Input: a0 = x, a1 = y
# Output: a0 = character to display
# ========================================
get_cell_char:
    addi sp, sp, -16
    sw t0, 0(sp)
    sw t1, 4(sp)
    sw t2, 8(sp)
    sw t3, 12(sp)
    
    la t0, gridsize
    lb t5, 0(t0)
    lb t6, 1(t0)
    
    beqz a0, is_wall
    addi t5, t5, -1
    beq a0, t5, is_wall
    
    beqz a1, is_wall
    addi t6, t6, -1
    beq a1, t6, is_wall
    
    j check_character

is_wall:
    li a0, 35
    j get_cell_done

check_character:
    la t0, character
    lb t1, 0(t0)
    lb t2, 1(t0)
    bne a0, t1, check_match
    bne a1, t2, check_match
    li a0, 64
    j get_cell_done

check_match:
    la t0, hasMatch
    lb t3, 0(t0)
    bnez t3, check_candle

    la t0, match
    lb t1, 0(t0)
    lb t2, 1(t0)
    bne a0, t1, check_candle
    bne a1, t2, check_candle
    li a0, 77
    j get_cell_done

check_candle:
    la t0, candle
    lb t1, 0(t0)
    lb t2, 1(t0)
    bne a0, t1, check_shadow
    bne a1, t2, check_shadow

    la t0, candleLit
    lb t3, 0(t0)
    beqz t3, candle_unlit
    li a0, 42
    j get_cell_done
candle_unlit:
    li a0, 67
    j get_cell_done

check_shadow:
    la t0, shadowMonster
    lb t1, 0(t0)
    lb t2, 1(t0)
    bne a0, t1, empty_cell
    bne a1, t2, empty_cell
    li a0, 83
    j get_cell_done

empty_cell:
    li a0, 46

get_cell_done:
    lw t3, 12(sp)
    lw t2, 8(sp)
    lw t1, 4(sp)
    lw t0, 0(sp)
    addi sp, sp, 16
    ret

# ========================================
# PRINT_BOARD: Print the game board
# ========================================
print_board:
    addi sp, sp, -16
    sw ra, 0(sp)
    sw s0, 4(sp)
    sw s1, 8(sp)
    sw s2, 12(sp)
    
    la t0, gridsize
    lb s0, 0(t0)
    lb s1, 1(t0)
    
    li s2, 0
    
print_row_loop:
    li t4, 0
    
print_col_loop:
    addi sp, sp, -4
    sw t4, 0(sp)
    
    mv a0, t4
    mv a1, s2
    jal get_cell_char
    
    li a7, 11
    ecall
    
    lw t4, 0(sp)
    addi sp, sp, 4
    
    addi t4, t4, 1
    blt t4, s0, print_col_loop
    
    li a0, 10
    li a7, 11
    ecall
    
    addi s2, s2, 1
    blt s2, s1, print_row_loop
    
    li a0, 10
    li a7, 11
    ecall
    
    lw s2, 12(sp)
    lw s1, 8(sp)
    lw s0, 4(sp)
    lw ra, 0(sp)
    addi sp, sp, 16
    ret

# ========================================
# GET_INPUT: Read one character from user
# Output: a0 = character read
# ========================================
get_input:
    li a7, 12
    ecall
    ret

# ========================================
# GET_INTEGER: Read an integer from user
# Output: a0 = integer read
# ========================================
get_integer:
    li a7, 5
    ecall
    ret

# ========================================
# CAN_SPAWN_AT: Check if the shadow may appear on a tile
# Input: a0 = x, a1 = y, a2 = smallest allowed distance to the character
# Output: a0 = 1 if it may, 0 if not
# ========================================
can_spawn_at:
    # Manhattan distance to the character
    la t0, character
    lb t1, 0(t0)
    lb t2, 1(t0)
    
    sub t1, a0, t1
    bgez t1, spawn_abs_x_done
    sub t1, zero, t1
spawn_abs_x_done:
    
    sub t2, a1, t2
    bgez t2, spawn_abs_y_done
    sub t2, zero, t2
spawn_abs_y_done:
    
    add t1, t1, t2
    blt t1, a2, cannot_spawn
    
    la t0, match
    lb t1, 0(t0)
    lb t2, 1(t0)
    bne a0, t1, check_spawn_candle
    beq a1, t2, cannot_spawn
    
check_spawn_candle:
    la t0, candle
    lb t1, 0(t0)
    lb t2, 1(t0)
    bne a0, t1, spawn_ok
    beq a1, t2, cannot_spawn
    
spawn_ok:
    li a0, 1
    ret
    
cannot_spawn:
    li a0, 0
    ret

# ========================================
# RESPAWN_SHADOW: Move shadow to new random location
# Looks at every tile and picks evenly among the allowed ones: the n-th allowed
# tile replaces the earlier pick with a chance of 1 in n. On a small board there
# may be no tile 3 steps away, so the distance shrinks until one fits. This
# always finishes, unlike guessing until a random tile happens to be allowed.
# ========================================
respawn_shadow:
    addi sp, sp, -28
    sw ra, 0(sp)
    sw s0, 4(sp)
    sw s1, 8(sp)
    sw s2, 12(sp)
    sw s3, 16(sp)
    sw s4, 20(sp)
    sw s5, 24(sp)
    
    la t0, gridsize
    lb s2, 0(t0)
    lb s3, 1(t0)
    addi s2, s2, -1      # s2 = x of the right wall
    addi s3, s3, -1      # s3 = y of the bottom wall
    li s4, 3             # s4 = smallest allowed distance
    
respawn_search:
    li s5, 0             # s5 = allowed tiles found so far
    li s1, 1             # s1 = y
respawn_row:
    li s0, 1             # s0 = x
respawn_tile:
    mv a0, s0
    mv a1, s1
    mv a2, s4
    jal can_spawn_at
    beqz a0, respawn_next
    
    addi s5, s5, 1
    mv a0, s5
    jal rand
    bnez a0, respawn_next
    
    la t0, shadowMonster
    sb s0, 0(t0)
    sb s1, 1(t0)
    
respawn_next:
    addi s0, s0, 1
    blt s0, s2, respawn_tile
    addi s1, s1, 1
    blt s1, s3, respawn_row
    
    bnez s5, respawn_done
    addi s4, s4, -1      # nothing fits: allow one step closer
    j respawn_search
    
respawn_done:
    lw s5, 24(sp)
    lw s4, 20(sp)
    lw s3, 16(sp)
    lw s2, 12(sp)
    lw s1, 8(sp)
    lw s0, 4(sp)
    lw ra, 0(sp)
    addi sp, sp, 28
    ret

# ========================================
# CHECK_SHADOW_PROXIMITY: Check if shadow is adjacent
# ========================================
check_shadow_proximity:
    addi sp, sp, -24
    sw ra, 0(sp)
    sw s0, 4(sp)
    sw s1, 8(sp)
    sw s2, 12(sp)
    sw s3, 16(sp)
    sw s4, 20(sp)
    
    la t0, character
    lb s0, 0(t0)
    lb s1, 1(t0)
    
    la t0, shadowMonster
    lb s2, 0(t0)
    lb s3, 1(t0)
    
    sub s4, s0, s2
    bgez s4, abs_x_done
    sub s4, zero, s4
abs_x_done:
    
    sub t6, s1, s3
    bgez t6, abs_y_done
    sub t6, zero, t6
abs_y_done:
    
    # Check if both |dx| <= 1 AND |dy| <= 1 (Chebyshev distance)
    li t5, 1
    bgt s4, t5, not_adjacent    # if |dx| > 1, not adjacent
    bgt t6, t5, not_adjacent    # if |dy| > 1, not adjacent
    
    # Both are <= 1, so shadow is adjacent (including diagonals)
    # Trigger fear increase
    la t0, fearFactor
    lb t1, 0(t0)
    addi t1, t1, 10
    sb t1, 0(t0)
    
    la a0, msg_fear
    li a7, 4
    ecall
    
    la t0, fearFactor
    lb a0, 0(t0)
    li a7, 1
    ecall
    
    la a0, newline
    li a7, 4
    ecall
    
    jal respawn_shadow

not_adjacent:
    lw s4, 20(sp)
    lw s3, 16(sp)
    lw s2, 12(sp)
    lw s1, 8(sp)
    lw s0, 4(sp)
    lw ra, 0(sp)
    addi sp, sp, 24
    ret

# ========================================
# MOVE_SHADOW: Move shadow monster towards character
# ========================================
move_shadow:
    addi sp, sp, -20
    sw t0, 0(sp)
    sw t1, 4(sp)
    sw t2, 8(sp)
    sw t3, 12(sp)
    sw t4, 16(sp)
    
    la t0, character
    lb t1, 0(t0)
    lb t2, 1(t0)
    
    la t0, shadowMonster
    lb t3, 0(t0)
    lb t4, 1(t0)
    
    blt t3, t1, shadow_right
    bgt t3, t1, shadow_left
    j shadow_move_y

shadow_right:
    addi t3, t3, 1
    j shadow_update

shadow_left:
    addi t3, t3, -1
    j shadow_update

shadow_move_y:
    blt t4, t2, shadow_down
    bgt t4, t2, shadow_up
    j shadow_update

shadow_down:
    addi t4, t4, 1
    j shadow_update

shadow_up:
    addi t4, t4, -1

shadow_update:
    la t0, shadowMonster
    sb t3, 0(t0)
    sb t4, 1(t0)
    
    lw t4, 16(sp)
    lw t3, 12(sp)
    lw t2, 8(sp)
    lw t1, 4(sp)
    lw t0, 0(sp)
    addi sp, sp, 20
    ret

# ========================================
# CHECK_CANDLE_INTERACTION: Check if character lights candle
# ========================================
check_candle_interaction:
    addi sp, sp, -24
    sw ra, 0(sp)
    sw t0, 4(sp)
    sw t1, 8(sp)
    sw t2, 12(sp)
    sw t3, 16(sp)
    sw t4, 20(sp)
    
    la t0, character
    lb t1, 0(t0)
    lb t2, 1(t0)
    
    la t0, candle
    lb t3, 0(t0)
    lb t4, 1(t0)
    
    bne t1, t3, no_candle_interaction
    bne t2, t4, no_candle_interaction
    
    la t0, hasMatch
    lb t5, 0(t0)
    beqz t5, no_match_for_candle
    
    la t0, candleLit
    li t5, 1
    sb t5, 0(t0)
    j no_candle_interaction

no_match_for_candle:
    la a0, msg_need_match
    li a7, 4
    ecall

no_candle_interaction:
    lw t4, 20(sp)
    lw t3, 16(sp)
    lw t2, 12(sp)
    lw t1, 8(sp)
    lw t0, 4(sp)
    lw ra, 0(sp)
    addi sp, sp, 24
    ret

# ========================================
# CHECK_MATCH_PICKUP: Check if character picked up match
# ========================================
check_match_pickup:
    addi sp, sp, -24
    sw ra, 0(sp)
    sw t0, 4(sp)
    sw t1, 8(sp)
    sw t2, 12(sp)
    sw t3, 16(sp)
    sw t4, 20(sp)
    
    la t0, character
    lb t1, 0(t0)
    lb t2, 1(t0)
    
    la t0, match
    lb t3, 0(t0)
    lb t4, 1(t0)
    
    bne t1, t3, no_match_pickup
    bne t2, t4, no_match_pickup
    
    la t0, hasMatch
    lb t5, 0(t0)
    bnez t5, no_match_pickup
    
    li t5, 1
    sb t5, 0(t0)
    
    la a0, msg_match_pickup
    li a7, 4
    ecall

no_match_pickup:
    lw t4, 20(sp)
    lw t3, 16(sp)
    lw t2, 12(sp)
    lw t1, 8(sp)
    lw t0, 4(sp)
    lw ra, 0(sp)
    addi sp, sp, 24
    ret

# ========================================
# MOVE_CHARACTER: Move character and update game state
# Input: a0 = direction character
# Output: a0 = 1 if the character moved, 0 if a wall is in the way
# ========================================
move_character:
    addi sp, sp, -16
    sw ra, 0(sp)
    sw s0, 4(sp)
    sw s1, 8(sp)
    sw s2, 12(sp)
    
    mv s0, a0
    
    la t0, character
    lb s1, 0(t0)
    lb s2, 1(t0)
    
    li t0, 119
    beq s0, t0, move_up
    li t0, 115
    beq s0, t0, move_down
    li t0, 97
    beq s0, t0, move_left
    li t0, 100
    beq s0, t0, move_right
    j invalid_move
    
move_up:
    addi s2, s2, -1
    j check_bounds
move_down:
    addi s2, s2, 1
    j check_bounds
move_left:
    addi s1, s1, -1
    j check_bounds
move_right:
    addi s1, s1, 1
    
check_bounds:
    li t0, 1
    blt s1, t0, invalid_move
    blt s2, t0, invalid_move
    
    la t0, gridsize
    lb t1, 0(t0)
    lb t2, 1(t0)
    
    addi t1, t1, -1
    addi t2, t2, -1
    
    bge s1, t1, invalid_move
    bge s2, t2, invalid_move
    
    la t0, character
    sb s1, 0(t0)
    sb s2, 1(t0)
    
    jal check_match_pickup
    jal check_candle_interaction
    
    # The light ends the night, so the shadow gets no last move
    la t0, candleLit
    lb t1, 0(t0)
    bnez t1, move_ok
    
    jal move_shadow
    jal check_shadow_proximity
    
move_ok:
    li a0, 1
    j move_done

invalid_move:
    la a0, msg_invalid_move
    li a7, 4
    ecall
    li a0, 0

move_done:
    lw s2, 12(sp)
    lw s1, 8(sp)
    lw s0, 4(sp)
    lw ra, 0(sp)
    addi sp, sp, 16
    ret

# ========================================
# INIT_GAME: Initialize game state
# ========================================
init_game:
    addi sp, sp, -28
    sw ra, 0(sp)
    sw s0, 4(sp)
    sw s1, 8(sp)
    sw s2, 12(sp)
    sw s3, 16(sp)
    sw s4, 20(sp)
    sw s5, 24(sp)
    
    la t0, fearFactor
    sb zero, 0(t0)
    la t0, hasMatch
    sb zero, 0(t0)
    la t0, candleLit
    sb zero, 0(t0)
    
    la t0, gridsize
    lb s5, 0(t0)
    lb t6, 1(t0)
    
    addi s5, s5, -2
    addi t6, t6, -2
    
    mv a0, s5
    jal rand
    addi s0, a0, 1
    la t0, character
    sb s0, 0(t0)
    
    mv a0, t6
    jal rand
    addi s1, a0, 1
    la t0, character
    sb s1, 1(t0)
    
gen_match:
    mv a0, s5
    jal rand
    addi s2, a0, 1
    
    mv a0, t6
    jal rand
    addi s3, a0, 1
    
    bne s2, s0, check_match_y
    beq s3, s1, gen_match
check_match_y:
    beq s2, s0, gen_match_diff_y
    j store_match
gen_match_diff_y:
    beq s3, s1, gen_match
    
store_match:
    la t0, match
    sb s2, 0(t0)
    sb s3, 1(t0)
    
gen_candle:
    mv a0, s5
    jal rand
    addi t1, a0, 1
    
    mv a0, t6
    jal rand
    addi t2, a0, 1
    
    bne t1, s0, check_candle_match
    beq t2, s1, gen_candle
    
check_candle_match:
    bne t1, s2, store_candle
    beq t2, s3, gen_candle
    
store_candle:
    la t0, candle
    sb t1, 0(t0)
    sb t2, 1(t0)
    
gen_shadow_init:
    mv a0, s5
    jal rand
    addi t1, a0, 1
    
    mv a0, t6
    jal rand
    addi t2, a0, 1
    
    bne t1, s0, check_shadow_match_init
    beq t2, s1, gen_shadow_init
    
check_shadow_match_init:
    bne t1, s2, check_shadow_candle_init
    beq t2, s3, gen_shadow_init
    
check_shadow_candle_init:
    la t0, candle
    lb t3, 0(t0)
    lb t4, 1(t0)
    bne t1, t3, store_shadow_init
    beq t2, t4, gen_shadow_init
    
store_shadow_init:
    la t0, shadowMonster
    sb t1, 0(t0)
    sb t2, 1(t0)
    
    # Save initial positions for map reset
    la t0, init_character
    sb s0, 0(t0)
    sb s1, 1(t0)
    
    la t0, init_match
    sb s2, 0(t0)
    sb s3, 1(t0)
    
    la t0, init_candle
    la t3, candle
    lb t4, 0(t3)
    lb t5, 1(t3)
    sb t4, 0(t0)
    sb t5, 1(t0)
    
    la t0, init_shadow
    la t3, shadowMonster
    lb t4, 0(t3)
    lb t5, 1(t3)
    sb t4, 0(t0)
    sb t5, 1(t0)
    
    lw s5, 24(sp)
    lw s4, 20(sp)
    lw s3, 16(sp)
    lw s2, 12(sp)
    lw s1, 8(sp)
    lw s0, 4(sp)
    lw ra, 0(sp)
    addi sp, sp, 28
    ret

# ========================================
# RESET_TO_INITIAL_MAP: Reset game to saved initial positions
# ========================================
reset_to_initial_map:
    addi sp, sp, -12
    sw ra, 0(sp)
    sw t0, 4(sp)
    sw t1, 8(sp)
    
    # Reset game state flags
    la t0, fearFactor
    sb zero, 0(t0)
    la t0, hasMatch
    sb zero, 0(t0)
    la t0, candleLit
    sb zero, 0(t0)
    
    # Restore character position
    la t0, init_character
    lb t1, 0(t0)
    la t2, character
    sb t1, 0(t2)
    lb t1, 1(t0)
    sb t1, 1(t2)
    
    # Restore match position
    la t0, init_match
    lb t1, 0(t0)
    la t2, match
    sb t1, 0(t2)
    lb t1, 1(t0)
    sb t1, 1(t2)
    
    # Restore candle position
    la t0, init_candle
    lb t1, 0(t0)
    la t2, candle
    sb t1, 0(t2)
    lb t1, 1(t0)
    sb t1, 1(t2)
    
    # Restore shadow position
    la t0, init_shadow
    lb t1, 0(t0)
    la t2, shadowMonster
    sb t1, 0(t2)
    lb t1, 1(t0)
    sb t1, 1(t2)
    
    lw t1, 8(sp)
    lw t0, 4(sp)
    lw ra, 0(sp)
    addi sp, sp, 12
    ret

# ========================================
# GET_BOARD_SIZE: Prompt user for board dimensions
# ========================================
get_board_size:
    addi sp, sp, -12
    sw ra, 0(sp)
    sw t0, 4(sp)
    sw t1, 8(sp)

get_width:
    la a0, msg_ask_width
    li a7, 4
    ecall
    
    jal get_integer
    mv t0, a0
    
    li t1, 5
    blt t0, t1, invalid_width
    li t1, 99            # positions are stored in single bytes
    bgt t0, t1, width_too_big
    
    la t2, gridsize
    sb t0, 0(t2)
    j get_height

invalid_width:
    la a0, msg_invalid_size
    li a7, 4
    ecall
    j get_width

width_too_big:
    la a0, msg_too_big
    li a7, 4
    ecall
    j get_width

get_height:
    la a0, msg_ask_height
    li a7, 4
    ecall
    
    jal get_integer
    mv t0, a0
    
    li t1, 5
    blt t0, t1, invalid_height
    li t1, 99
    bgt t0, t1, height_too_big
    
    la t2, gridsize
    sb t0, 1(t2)
    j size_done

invalid_height:
    la a0, msg_invalid_size
    li a7, 4
    ecall
    j get_height

height_too_big:
    la a0, msg_too_big
    li a7, 4
    ecall
    j get_height

size_done:
    lw t1, 8(sp)
    lw t0, 4(sp)
    lw ra, 0(sp)
    addi sp, sp, 12
    ret

# ========================================
# GET_NUM_PLAYERS: Prompt user for number of players
# ========================================
get_num_players:
    addi sp, sp, -12
    sw ra, 0(sp)
    sw t0, 4(sp)
    sw t1, 8(sp)

ask_players:
    la a0, msg_ask_players
    li a7, 4
    ecall
    
    jal get_integer
    mv t0, a0
    
    # Validate (minimum 1)
    li t1, 1
    blt t0, t1, invalid_players
    
    # Store number of players
    la t2, num_players
    sw t0, 0(t2)
    j players_done

invalid_players:
    la a0, msg_invalid_players
    li a7, 4
    ecall
    j ask_players

players_done:
    lw t1, 8(sp)
    lw t0, 4(sp)
    lw ra, 0(sp)
    addi sp, sp, 12
    ret

# ========================================
# INIT_PLAYER_DATA: Fill in the player arrays that _start made room for
# ========================================
init_player_data:
    addi sp, sp, -16
    sw ra, 0(sp)
    sw t0, 4(sp)
    sw t1, 8(sp)
    sw t2, 12(sp)
    
    la t0, player_scores_ptr
    lw t2, 0(t0)    # Keep pointer to scores array in t2
    la t0, player_ids_ptr
    lw t3, 0(t0)    # Keep pointer to IDs array in t3
    
    # Initialize scores to 0 and IDs to their index
    la t0, num_players
    lw t1, 0(t0)
    li t4, 0        # Counter
    
init_loop:
    beq t4, t1, init_done
    
    # Initialize score to 0
    add t5, t2, t4
    sb zero, 0(t5)
    
    # Initialize ID to player number (t4)
    slli t6, t4, 2  # multiply by 4 for word offset
    add t5, t3, t6
    sw t4, 0(t5)
    
    addi t4, t4, 1
    j init_loop
    
init_done:
    lw t2, 12(sp)
    lw t1, 8(sp)
    lw t0, 4(sp)
    lw ra, 0(sp)
    addi sp, sp, 16
    ret

# ========================================
# SHOW_LEADERBOARD: Display final rankings
# ========================================
show_leaderboard:
    addi sp, sp, -32
    sw ra, 0(sp)
    sw s0, 4(sp)
    sw s1, 8(sp)
    sw s2, 12(sp)
    sw s3, 16(sp)
    sw s4, 20(sp)
    sw s5, 24(sp)
    sw s6, 28(sp)
    
    # Print leaderboard header
    la a0, msg_leaderboard
    li a7, 4
    ecall
    
    # Get pointers and player count
    la s0, num_players
    lw s0, 0(s0)        # s0 = num_players
    la t0, player_scores_ptr
    lw s5, 0(t0)        # s5 = player_scores array pointer
    la t0, player_ids_ptr
    lw s6, 0(t0)        # s6 = player_ids array pointer
    
    # Bubble sort players by fear (ascending), keeping IDs paired
    li s1, 0            # s1 = i (outer loop)
    
outer_loop:
    addi s2, s0, -1     # s2 = num_players - 1
    bge s1, s2, sort_done
    
    li s3, 0            # s3 = j (inner loop)
    sub s4, s0, s1      # s4 = num_players - i
    addi s4, s4, -1     # s4 = num_players - i - 1
    
inner_loop:
    bge s3, s4, inner_done
    
    # Compare player_scores[j] with player_scores[j+1]
    add t1, s5, s3      # t1 = &player_scores[j]
    lb t2, 0(t1)        # t2 = player_scores[j]
    lb t3, 1(t1)        # t3 = player_scores[j+1]
    
    ble t2, t3, no_swap
    
    # Swap scores
    sb t3, 0(t1)
    sb t2, 1(t1)
    
    # Also swap corresponding player IDs
    slli t4, s3, 2      # t4 = j * 4
    add t5, s6, t4      # t5 = &player_ids[j]
    lw t6, 0(t5)        # t6 = player_ids[j]
    lw t0, 4(t5)        # t0 = player_ids[j+1]
    sw t0, 0(t5)        # player_ids[j] = player_ids[j+1]
    sw t6, 4(t5)        # player_ids[j+1] = temp
    
no_swap:
    addi s3, s3, 1
    j inner_loop
    
inner_done:
    addi s1, s1, 1
    j outer_loop
    
sort_done:
    # Print sorted leaderboard
    li s1, 0            # s1 = rank counter
    
print_ranks:
    bge s1, s0, leaderboard_done
    
    # Print rank number
    la a0, msg_rank
    li a7, 4
    ecall
    
    addi a0, s1, 1      # rank = i + 1
    li a7, 1
    ecall
    
    la a0, msg_rank_player
    li a7, 4
    ecall
    
    # Print original player ID (now sorted)
    slli t0, s1, 2      # t0 = rank * 4
    add t0, s6, t0      # t0 = &player_ids[rank]
    lw a0, 0(t0)        # Load player ID
    addi a0, a0, 1      # Display as 1-indexed
    li a7, 1
    ecall
    
    la a0, msg_rank_fear
    li a7, 4
    ecall
    
    # Print fear score
    add t0, s5, s1      # t0 = &player_scores[rank]
    lb a0, 0(t0)
    li a7, 1
    ecall
    
    addi s1, s1, 1
    j print_ranks
    
leaderboard_done:
    # A fear of 100 means the shadows won, so 100 cannot be a winning score
    lb t0, 0(s5)
    li t1, 100
    blt t0, t1, someone_survived
    
    la a0, msg_no_winner
    li a7, 4
    ecall
    j winner_done
    
someone_survived:
    # Check for ties - count how many players have the winning (lowest) score
    lb t0, 0(s5)        # t0 = winning score (lowest fear)
    li t1, 1            # t1 = count of tied players (start at 1)
    li t2, 1            # t2 = index to check
    
count_ties_loop:
    bge t2, s0, ties_counted
    add t3, s5, t2      # t3 = &player_scores[t2]
    lb t4, 0(t3)        # t4 = player_scores[t2]
    bne t4, t0, ties_counted  # If score differs, stop counting
    addi t1, t1, 1      # Increment tie count
    addi t2, t2, 1
    j count_ties_loop
    
ties_counted:
    # t1 now contains the number of tied players
    li t2, 1
    bgt t1, t2, print_tie_message
    
    # No tie - single winner
    la a0, msg_winner
    li a7, 4
    ecall
    
    lw a0, 0(s6)        # player_ids[0] = winner's original ID
    addi a0, a0, 1      # Display as 1-indexed
    li a7, 1
    ecall
    
    la a0, msg_winner_fear
    li a7, 4
    ecall
    
    lb a0, 0(s5)        # player_scores[0] = lowest fear
    li a7, 1
    ecall
    
    la a0, msg_winner_suffix
    li a7, 4
    ecall
    j winner_done
    
print_tie_message:
    # Multiple winners - print tie message
    la a0, msg_tie
    li a7, 4
    ecall
    
    # Print all tied players
    li t2, 0            # t2 = index
print_tied_players:
    bge t2, t1, tie_players_done
    
    # Print player ID
    slli t3, t2, 2      # t3 = index * 4
    add t3, s6, t3      # t3 = &player_ids[index]
    lw a0, 0(t3)        # Load player ID
    addi a0, a0, 1      # Display as 1-indexed
    li a7, 1
    ecall
    
    # Print separator if not last player
    addi t4, t1, -1
    bge t2, t4, skip_separator
    la a0, msg_tie_separator
    li a7, 4
    ecall
    
skip_separator:
    addi t2, t2, 1
    j print_tied_players
    
tie_players_done:
    la a0, msg_tie_fear
    li a7, 4
    ecall
    
    lb a0, 0(s5)        # Print the tied fear score
    li a7, 1
    ecall
    
    la a0, msg_winner_suffix
    li a7, 4
    ecall
    
winner_done:
    lw s6, 28(sp)
    lw s5, 24(sp)
    lw s4, 20(sp)
    lw s3, 16(sp)
    lw s2, 12(sp)
    lw s1, 8(sp)
    lw s0, 4(sp)
    lw ra, 0(sp)
    addi sp, sp, 32
    ret

# ========================================
# WAIT_FOR_ENTER: Wait for user to press enter
# ========================================
wait_for_enter:
    addi sp, sp, -4
    sw ra, 0(sp)
    
    la a0, msg_press_enter
    li a7, 4
    ecall
    
    # Read until newline
wait_loop:
    li a7, 12
    ecall
    li t0, 10           # newline
    bne a0, t0, wait_loop
    
    lw ra, 0(sp)
    addi sp, sp, 4
    ret

_start:
    # Seed the random number generator with the time, kept between 1 and 2^31 - 2
    li a7, 30
    ecall
    li t1, 0x7ffffffe
    remu a0, a0, t1
    addi a0, a0, 1
    la t0, seed
    sw a0, 0(t0)

    # Print welcome message
    la a0, msg_welcome
    li a7, 4
    ecall
    
    # Get number of players
    jal get_num_players
    
    # Get board size
    jal get_board_size
    
    # Initialize game map (generates positions once)
    jal init_game
    
    # Main multiplayer loop
    addi sp, sp, -16
    sw ra, 0(sp)
    sw s0, 4(sp)
    sw s2, 8(sp)
    sw s3, 12(sp)
    mv s0, sp            # s0 = where the stack was before the arrays and undo states
    
    # Make room for the player arrays on the program stack
    la t0, num_players
    lw t1, 0(t0)
    slli t2, t1, 2       # player_ids: 4 bytes per player
    sub sp, sp, t2
    la t0, player_ids_ptr
    sw sp, 0(t0)
    addi t1, t1, 3       # player_scores: 1 byte per player, rounded up to whole words
    andi t1, t1, -4
    sub sp, sp, t1
    la t0, player_scores_ptr
    sw sp, 0(t0)
    
    # Undo states go below the arrays
    la t0, undo_stack_base
    sw sp, 0(t0)
    
    # Initialize player data
    jal init_player_data
    
    # Set current player to 0
    la t0, current_player
    sw zero, 0(t0)

player_turn_start:
    # Check if all players have finished
    la t0, current_player
    lw t1, 0(t0)
    la t2, num_players
    lw t2, 0(t2)
    bge t1, t2, all_players_done
    
    # Drop the undo states of the turn before
    la t0, undo_stack_base
    lw sp, 0(t0)
    
    # Reset map to initial state for this player
    jal reset_to_initial_map
    
    # Print player turn message
    la a0, msg_player_turn
    li a7, 4
    ecall
    
    la t0, current_player
    lw a0, 0(t0)
    addi a0, a0, 1      # Display as 1-indexed
    li a7, 1
    ecall
    
    la a0, msg_turn_suffix
    li a7, 4
    ecall
    
game_loop:
    jal print_board
    
    # Check win condition
    la t0, candleLit
    lb t1, 0(t0)
    bnez t1, game_won
    
    # Check lose condition
    la t0, fearFactor
    lb t1, 0(t0)
    li t2, 100
    bge t1, t2, game_lost
    
    la a0, msg_input_prompt
    li a7, 4
    ecall
    
    jal get_input
    mv s3, a0
    
    la a0, newline
    li a7, 4
    ecall
    
    mv a0, s3
    li t0, 113  # 'q'
    beq a0, t0, exit
    
    li t0, 114  # 'r'
    beq a0, t0, restart_turn
    
    li t0, 117  # 'u'
    beq a0, t0, undo_move
    
    # Check if valid movement key
    li t0, 119  # 'w'
    beq a0, t0, valid_input
    li t0, 97   # 'a'
    beq a0, t0, valid_input
    li t0, 115  # 's'
    beq a0, t0, valid_input
    li t0, 100  # 'd'
    beq a0, t0, valid_input
    
    la a0, msg_invalid_input
    li a7, 4
    ecall
    j game_loop
    
valid_input:
    addi sp, sp, -8      # room for one saved state on the program stack
    mv a0, sp
    jal push_state
    
    mv a0, s3
    jal move_character
    bnez a0, game_loop
    addi sp, sp, 8       # blocked by a wall: nothing changed, so forget the state
    j game_loop

undo_move:
    la t0, undo_stack_base
    lw t1, 0(t0)
    beq sp, t1, undo_failed
    
    mv a0, sp
    jal pop_state
    addi sp, sp, 8       # release the state that was just restored
    
    la a0, msg_undo_success
    li a7, 4
    ecall
    j game_loop
    
undo_failed:
    la a0, msg_undo_empty
    li a7, 4
    ecall
    j game_loop

restart_turn:
    la a0, msg_restart
    li a7, 4
    ecall
    j player_turn_start

game_won:
    la a0, msg_candle_lit
    li a7, 4
    ecall
    j record_score

game_lost:
    la a0, msg_game_over
    li a7, 4
    ecall
    j record_score

record_score:
    # Save current player's final fear
    la t0, current_player
    lw t1, 0(t0)
    la t2, player_scores_ptr
    lw t2, 0(t2)        # Get scores array pointer
    add t2, t2, t1      # Add offset
    la t3, fearFactor
    lb t4, 0(t3)
    sb t4, 0(t2)
    
    # Print player finished message
    la a0, msg_player_finished
    li a7, 4
    ecall
    
    la t0, current_player
    lw a0, 0(t0)
    addi a0, a0, 1
    li a7, 1
    ecall
    
    la a0, msg_finished_fear
    li a7, 4
    ecall
    
    la t0, current_player
    lw t1, 0(t0)
    la t2, player_scores_ptr
    lw t2, 0(t2)
    add t2, t2, t1
    lb a0, 0(t2)
    li a7, 1
    ecall
    
    la a0, newline
    li a7, 4
    ecall
    
    # Move to next player
    la t0, current_player
    lw t1, 0(t0)
    addi t1, t1, 1
    sw t1, 0(t0)
    
    # Check if more players remain
    la t2, num_players
    lw t2, 0(t2)
    bge t1, t2, all_players_done
    
    # Wait for next player
    jal wait_for_enter
    j player_turn_start

all_players_done:
    # Show final leaderboard
    jal show_leaderboard
    
    mv sp, s0            # release the undo states and the player arrays
    lw s3, 12(sp)
    lw s2, 8(sp)
    lw s0, 4(sp)
    lw ra, 0(sp)
    addi sp, sp, 16
    j exit

exit:
    la a0, msg_goodbye
    li a7, 4
    ecall

    li a7, 10
    ecall