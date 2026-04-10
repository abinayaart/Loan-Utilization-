from app import create_app
from app.extensions import db
from sqlalchemy import text

app = create_app()

def clear_data():
    with app.app_context():
        # Handle SQLite vs MySQL syntax for FK checks
        is_sqlite = 'sqlite' in str(db.engine.url)
        
        if is_sqlite:
            db.session.execute(text('PRAGMA foreign_keys = OFF'))
        else:
            db.session.execute(text('SET FOREIGN_KEY_CHECKS = 0'))
        
        # List of tables to truncate
        tables = ['users', 'roles', 'loans', 'documents', 'assets', 'credit_scores', 'notifications']
        
        for table in tables:
            try:
                if is_sqlite:
                    db.session.execute(text(f'DELETE FROM {table}'))
                else:
                    db.session.execute(text(f'TRUNCATE TABLE {table}'))
                print(f'Cleared {table}')
            except Exception as e:
                print(f'Error clearing {table}: {e}')
        
        if is_sqlite:
            db.session.execute(text('PRAGMA foreign_keys = ON'))
        else:
            db.session.execute(text('SET FOREIGN_KEY_CHECKS = 1'))
            
        db.session.commit()
        print("Database cleared successfully.")

if __name__ == "__main__":
    clear_data()
