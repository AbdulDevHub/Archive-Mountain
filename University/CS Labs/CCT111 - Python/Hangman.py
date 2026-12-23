# Program: Hangman
# Name: Abdul Khan
# Date: March 14, 2022
# Description: Play the game of hangman through python's console

import random

def load_words(WORDLIST_FILENAME: str) -> list[str]:
    """
    load_words. This function populates and returns a list of words, given
    the filename of the wordlist.
    """
    wordlist = list()
    # 'with' can automate finish 'open' and 'close' file
    with open(WORDLIST_FILENAME) as f:
        # fetch one line each time, include '\n'
        for line in f:
            # strip '\n', then append it to wordlist
            wordlist.append(line.rstrip('\n'))
    return wordlist

def graphic_text(text: str) -> None:
    """
    Print the text in an appealing and graphical format
    """
    print("\n       ---------------------------")
    print(" " * int(7 + (27 - len(text)) / 2) + text)
    print("       ---------------------------\n")

def did_player_win(player_won: bool, random_word: str) -> None:
    """
    Prints outcome of game graphically depending on whether player won or lost
    """
    bottom_border = "-" * int((23 - len(random_word)) / 2) # Ex: --- The Word...Bye ---
    # Top Border
    print("-" * (len(bottom_border) * 2 + 15 + len(random_word)))
    # Middle
    if player_won: print((" " * 15) + "YOU WON!!!")
    else: print((" " * 15) + "YOU LOST!!!")
    # Bottom Border
    print(bottom_border, "The Word Was", random_word, bottom_border)

def user_guess_result(remaining_chances: int, incorrect_letter_guesses: str, encoded_word: str) -> None:
    """
    Use parameter game values to output the result of the game after the user's
    correct/incorrect guess
    """
    print("Chances Remaining:", remaining_chances)

    # Prints None if user has yet to incorrectly guess a letter
    if incorrect_letter_guesses == "": print("Missed Letters/Digits:", None)
    else: print("Missed Letters/Digits:", incorrect_letter_guesses)

    # Uses join to space out the letters and "_"'s of the encoded word
    print("Encoded Word:", " ".join(encoded_word))

def set_encoded_word(random_word: str) -> str:
    """
    Returns the original word encoded as "_" while ignoring "-" and "'"
    """
    encoded_word = ""
    for i in range(len(random_word)):
        # Checks random_word indexes for "-" and "'"
        if random_word[i] in "-'":
            encoded_word += random_word[i]
        else: encoded_word += "_"
    return encoded_word

def update_encoded_word(random_word: str, encoded_word: str, guessed_letter: str) -> str:
    """
    Fills in the appropriate underscores ("_") with the correctly guessed letter
    based on the letter's corresponding position in the random_word.
    """
    new_encoded_word = ""
    for i in range(len(random_word)):
        # Checks indexes where letter is present in random_word and updates encoded_word accordingly
        if random_word[i].upper() == guessed_letter: # gussed_letter already uppercase
            new_encoded_word += random_word[i]
        else: new_encoded_word += encoded_word[i]
    return new_encoded_word

# A constant variable that will be used to output the description of the game
GAME_DESCRIPTION = """GAME DESCRIPTION: Hangman is a simple word guessing 
game where you will try to guess an unknown word 
by individually guessing its letters. If you 
incorrectly guess the letter more than 10 times, 
you will lose the game!!!!"""

def game_console() -> None:
    """
    Responsible for outputting correct gameplay instructions and outcomes, along
    with updating game values to match user input.
    """
    # Welcome player and output the game description
    graphic_text("LETS PLAY HANGMAN")
    print(GAME_DESCRIPTION)
    graphic_text("Begin!")

    # Assign the game's starting values
    wordlist = load_words('words.txt')
    random_word = wordlist[random.randint(0, len(wordlist) - 1)] # Choose random word from wordlist
    encoded_word = set_encoded_word(random_word) # Encode the random_word
    remaining_chances = 10
    incorrect_letter_guesses = "" # Represents incorrect chosen letters

    # Output values to alert user of starting values and encoded word
    user_guess_result(remaining_chances, incorrect_letter_guesses, encoded_word)
    print("________________________________________________\n")

    # Keep asking for user letter input until player wins or loses the game
    while encoded_word != random_word and remaining_chances > 0:
        guessed_letter = input("Your guess (letters only): ").upper()

        ### Output further instructions, updated game values, or faulty input based on user letter input ###
        # If user enters faulty input
        if (not guessed_letter.isalpha()) or len(guessed_letter) != 1:
            print("Not a valid character. Please enter a letter.")
        elif guessed_letter in (incorrect_letter_guesses + encoded_word.upper()):
            print("You have already tried this letter or digit. Guess again!")

        # If user guesses letter correctly
        elif guessed_letter in random_word.upper():
            # Update encoded_word to reflect correctly guessed letter -> Output result of correct user guess
            encoded_word = update_encoded_word(random_word, encoded_word, guessed_letter)
            user_guess_result(remaining_chances, incorrect_letter_guesses, encoded_word)

        # If user incorrectly guessed letter
        else:
            # Alert user and update game values to reflect incorrect guess
            print("This letter is not present in the word.")
            remaining_chances -= 1
            incorrect_letter_guesses += guessed_letter

            # Output result of incorrect user guess
            user_guess_result(remaining_chances, incorrect_letter_guesses, encoded_word)

        # Bottom border after the result of the user's guess is outputted
        print("________________________________________________\n")

    # Display outcome of game
    did_player_win(encoded_word == random_word, random_word)
    graphic_text("GOOD GAME!!!")

# Start the game!
game_console()
