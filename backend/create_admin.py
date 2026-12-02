
from getpass import getpass
from models.user_model import create_user, get_user_by_email


print("================================")
print("       KWIFT ADMIN SETUP")
print("================================")

# Get admin information
full_name = input("Enter admin full name: ").strip()
email = input("Enter admin email: ").strip().lower()
phone = input("Enter admin phone number: ").strip()

# Check required information
if not full_name or not email or not phone:
    print("Error: All fields are required.")
    exit()

# Check whether email already exists
if get_user_by_email(email):
    print("Error: This email is already registered.")
    exit()

# Get admin password
password = getpass("Enter admin password: ")
confirm_password = getpass("Confirm admin password: ")

if len(password) < 8:
    print("Error: Password must be at least 8 characters.")
    exit()

if password != confirm_password:
    print("Error: Passwords do not match.")
    exit()

# Create admin account
if create_user(full_name, email, phone, "admin", password):
    print("\nAdmin account created successfully!")
    print("You can now log in using your admin account.")
else:
    print("\nFailed to create admin account.")
