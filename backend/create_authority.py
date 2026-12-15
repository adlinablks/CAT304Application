from getpass import getpass
from werkzeug.security import generate_password_hash

from database.db import get_db_connection
from models.infrastructure_admin_model import get_available_authorities


def create_authority_account():

    print("================================")
    print("     KWIFT AUTHORITY SETUP")
    print("================================")

    # Retrieve existing authorities
    authorities = get_available_authorities()

    if not authorities:
        print("No available authorities found.")
        return

    print("\nAvailable Authorities:\n")

    for authority in authorities:
        print(
            f"{authority['id']} - "
            f"{authority['name']} "
            f"({authority['area']})"
        )

    try:
        authority_id = int(
            input("\nEnter authority ID: ")
        )

    except ValueError:
        print("Invalid authority ID.")
        return

    selected_authority = next(
        (
            authority
            for authority in authorities
            if authority["id"] == authority_id
        ),
        None
    )

    if not selected_authority:
        print("Selected authority does not exist.")
        return

    print(f"\nSelected Authority: {selected_authority['name']}")

    # Staff account information
    full_name = input("Enter staff full name: ").strip()
    email = input("Enter staff email: ").strip().lower()
    phone = input("Enter staff phone number: ").strip()

    if not full_name or not email or not phone:
        print("All fields are required.")
        return

    password = getpass("Enter staff password: ")
    confirm_password = getpass("Confirm staff password: ")

    if len(password) < 8:
        print("Password must be at least 8 characters.")
        return

    if password != confirm_password:
        print("Passwords do not match.")
        return

    password_hash = generate_password_hash(password)

    connection = get_db_connection()

    try:

        # Check whether authority is still available
        authority = connection.execute("""
            SELECT id, name
            FROM public.authorities_locations
            WHERE id = ?
            AND category IN ('authority', 'water_provider')
            FOR SHARE
        """, (authority_id,)).fetchone()

        if not authority:
            print("Authority is no longer available.")
            return

        # Prevent duplicate accounts
        existing_user = connection.execute("""
            SELECT id
            FROM public.users
            WHERE email = ?
        """, (email,)).fetchone()

        if existing_user:
            print("This email is already registered.")
            return

        # Create staff account
        user = connection.execute("""
            INSERT INTO public.users (
                full_name,
                email,
                phone,
                role,
                password_hash
            )
            VALUES (?, ?, ?, ?, ?)
            RETURNING id
        """, (
            full_name,
            email,
            phone,
            "authority",
            password_hash
        )).fetchone()

        user_id = user["id"]

        # Link account to authority
        connection.execute("""
            INSERT INTO
                public.infrastructure_authority_members (
                    user_id,
                    authority_id
                )
            VALUES (?, ?)
        """, (
            user_id,
            authority_id
        ))

        connection.commit()

        print("\n================================")
        print("Authority account created successfully!")
        print("================================")

        print(f"User ID: {user_id}")
        print(f"Staff Name: {full_name}")
        print(f"Email: {email}")
        print("Role: authority")
        print(f"Authority: {authority['name']}")

    except Exception as error:

        connection.rollback()

        print("Failed to create authority account.")
        print(type(error).__name__)

    finally:

        connection.close()


if __name__ == "__main__":
    create_authority_account()