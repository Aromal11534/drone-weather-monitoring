from getpass import getpass
import os
from pathlib import Path

from sqlalchemy import or_

BASE_DIR = Path(__file__).resolve().parent
db_path = (BASE_DIR / "users.db").resolve()
os.environ.setdefault("DATABASE_URL", f"sqlite:///{db_path.as_posix()}")

from auth import hash_password
from database import Base, SessionLocal, engine
from models import User


def get_user_by_identifier(db, identifier):
    return db.query(User).filter(
        or_(User.username == identifier, User.email == identifier, User.id == identifier)
    ).first()


def list_users():
    db = SessionLocal()
    try:
        users = db.query(User).order_by(User.id).all()
        if not users:
            print("No users found.")
            return

        print("\nUsers")
        print("-" * 72)
        print(f"{'ID':<6}{'Username':<18}{'Email':<28}{'Full Name'}")
        print("-" * 72)
        for user in users:
            full_name = user.full_name or ""
            print(f"{user.id:<6}{user.username:<18}{user.email:<28}{full_name}")
        print("-" * 72)
        print(f"Total users: {len(users)}")
    finally:
        db.close()


def search_users():
    term = input("Search term: ").strip()
    if not term:
        print("Search term is required.")
        return

    like = f"%{term}%"
    db = SessionLocal()
    try:
        users = db.query(User).filter(
            or_(
                User.username.ilike(like),
                User.email.ilike(like),
                User.full_name.ilike(like),
            )
        ).order_by(User.id).all()
        if not users:
            print("No matching users found.")
            return

        print("\nMatches")
        print("-" * 72)
        print(f"{'ID':<6}{'Username':<18}{'Email':<28}{'Full Name'}")
        print("-" * 72)
        for user in users:
            full_name = user.full_name or ""
            print(f"{user.id:<6}{user.username:<18}{user.email:<28}{full_name}")
        print("-" * 72)
        print(f"Matches: {len(users)}")
    finally:
        db.close()


def create_user():
    username = input("Username: ").strip()
    email = input("Email: ").strip()
    full_name = input("Full name (optional): ").strip()
    password = getpass("Password: ").strip()
    confirm = getpass("Confirm password: ").strip()

    if not username or not email or not password:
        print("Username, email, and password are required.")
        return

    if password != confirm:
        print("Passwords do not match.")
        return

    db = SessionLocal()
    try:
        existing = db.query(User).filter(
            or_(User.username == username, User.email == email)
        ).first()
        if existing:
            if existing.username == username:
                print("Username already exists.")
                return
            print("Email already exists.")
            return

        user = User(
            username=username,
            email=email,
            hashed_password=hash_password(password),
            full_name=full_name or None,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        print(f"User created: {user.username} (id {user.id})")
    finally:
        db.close()


def view_user():
    identifier = input("Username, email, or id: ").strip()
    if not identifier:
        print("An identifier is required.")
        return

    db = SessionLocal()
    try:
        lookup = int(identifier) if identifier.isdigit() else identifier
        user = get_user_by_identifier(db, lookup)
        if not user:
            print("User not found.")
            return

        print("\nUser Details")
        print("-" * 40)
        print(f"ID: {user.id}")
        print(f"Username: {user.username}")
        print(f"Email: {user.email}")
        print(f"Full Name: {user.full_name or ''}")
        print(f"Created At: {user.created_at}")
    finally:
        db.close()


def update_user():
    identifier = input("Username, email, or id to update: ").strip()
    if not identifier:
        print("An identifier is required.")
        return

    db = SessionLocal()
    try:
        lookup = int(identifier) if identifier.isdigit() else identifier
        user = get_user_by_identifier(db, lookup)
        if not user:
            print("User not found.")
            return

        new_username = input(f"New username [{user.username}]: ").strip()
        new_email = input(f"New email [{user.email}]: ").strip()
        new_full_name = input(f"New full name [{user.full_name or ''}]: ").strip()

        if new_username and new_username != user.username:
            existing = db.query(User).filter(User.username == new_username).first()
            if existing:
                print("Username already exists.")
                return
            user.username = new_username

        if new_email and new_email != user.email:
            existing = db.query(User).filter(User.email == new_email).first()
            if existing:
                print("Email already exists.")
                return
            user.email = new_email

        if new_full_name or new_full_name == "":
            user.full_name = new_full_name or None

        db.commit()
        db.refresh(user)
        print(f"User updated: {user.username} (id {user.id})")
    finally:
        db.close()


def reset_password():
    identifier = input("Username, email, or id: ").strip()
    if not identifier:
        print("An identifier is required.")
        return

    db = SessionLocal()
    try:
        lookup = int(identifier) if identifier.isdigit() else identifier
        user = get_user_by_identifier(db, lookup)
        if not user:
            print("User not found.")
            return

        password = getpass("New password: ").strip()
        confirm = getpass("Confirm password: ").strip()
        if not password:
            print("Password is required.")
            return
        if password != confirm:
            print("Passwords do not match.")
            return

        user.hashed_password = hash_password(password)
        db.commit()
        print("Password updated.")
    finally:
        db.close()


def delete_user():
    identifier = input("Username or email to delete: ").strip()
    if not identifier:
        print("A username or email is required.")
        return

    db = SessionLocal()
    try:
        user = db.query(User).filter(
            or_(User.username == identifier, User.email == identifier)
        ).first()
        if not user:
            print("User not found.")
            return

        confirm = input(
            f"Delete user {user.username} ({user.email})? [y/N]: "
        ).strip().lower()
        if confirm != "y":
            print("Delete cancelled.")
            return

        db.delete(user)
        db.commit()
        print(f"User deleted: {user.username}")
    finally:
        db.close()


def main():
    Base.metadata.create_all(bind=engine)
    while True:
        print("\nUser Management")
        print("1) List users")
        print("2) Search users")
        print("3) View user")
        print("4) Add user")
        print("5) Update user")
        print("6) Reset password")
        print("7) Delete user")
        print("8) Exit")
        choice = input("Select an option: ").strip().lower()

        if choice in {"1", "list", "ls"}:
            list_users()
        elif choice in {"2", "search", "find", "s"}:
            search_users()
        elif choice in {"3", "view", "v"}:
            view_user()
        elif choice in {"4", "add", "a"}:
            create_user()
        elif choice in {"5", "update", "u", "edit"}:
            update_user()
        elif choice in {"6", "reset", "password", "pw"}:
            reset_password()
        elif choice in {"7", "delete", "d", "del", "remove"}:
            delete_user()
        elif choice in {"8", "exit", "q", "quit"}:
            break
        else:
            print("Invalid option.")


if __name__ == "__main__":
    main()
