# Assignment 1: Richter Conversion
# Abdul Khan
# January 29, 2022
# Convert user inputted richter value into energy (joules) and tnt (tons)

def display_measurements() -> None:
    """
    Print the measurement table

    > ljust/rjust more efficient than creating 10+ variables in order to use
    string formatting in the form of %20s
    """
    print("Richter", "Joules".rjust(14), "TNT".rjust(23))
    print("1".ljust(10), joules_conversion(1), tnt_conversion(1).rjust(36))
    print("5".ljust(10), joules_conversion(5), tnt_conversion(5).rjust(30))
    print("9.1".ljust(10), joules_conversion(9.1), tnt_conversion(9.1).rjust(20))
    print("9.2".ljust(10), joules_conversion(9.2), tnt_conversion(9.2).rjust(20))
    print("9.5".ljust(10), joules_conversion(9.5), tnt_conversion(9.5).rjust(19))


def joules_conversion(richter: float) -> int:
    """
    Convert richter value into energy (joules)
    """
    return 10**(1.5 * richter + 4.8)


def tnt_conversion(richter: float) -> str:
    """
    Convert richter value into tnt (tons)

    > Return as str for formatting by rjust() function
    """
    return str(joules_conversion(richter) / 4.184e9)


def user_interface_conversion() -> None:
    """
    Ask user for richter value, then print value converted into energy and tnt
    """
    richter_value = float(input("\nPlease enter a Richter scale value: "))
    print("Richter scale value:", richter_value)
    print("Equivalence in joules:", joules_conversion(richter_value))
    print("Equivalence in tons of TNT:", tnt_conversion(richter_value))


# Display Measurement Table & Display User Converted Input
display_measurements()
user_interface_conversion()
