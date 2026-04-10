from app import create_app
from app.models.document import Document
from app.extensions import db

app = create_app()

with app.app_context():
    doc = Document.query.first()
    if doc:
        print(f'Sample document found:')
        print(f'  ID: {doc.id}')
        print(f'  File path: {doc.file_path}')
        print(f'  File name: {doc.file_name}')
        print(f'  User ID: {doc.user_id}')
        print(f'\nTest URL: /api/documents/{doc.id}/file?jwt=YOUR_TOKEN_HERE')
    else:
        print('No documents found in database')
    
    print(f'\nTotal documents: {Document.query.count()}')
