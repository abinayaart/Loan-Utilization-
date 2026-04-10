from flask import Flask, send_from_directory, jsonify
import os

app = Flask(__name__)
app.config['UPLOAD_FOLDER'] = 'uploads'

@app.route('/test_proof/<int:repayment_id>')
def test_proof(repayment_id):
    try:
        # Simulate the path from database
        payment_proof_path = '/uploads/repayments/repayment_1_1771209056.678871_IMG-20260216-WA0001.jpg'
        
        # Get the upload folder from config
        upload_folder = app.config.get('UPLOAD_FOLDER')
        
        # Remove leading /uploads/ from the path
        file_path = payment_proof_path.replace('/uploads/', '')
        
        # Normalize path separators to forward slashes
        file_path_normalized = file_path.replace('\\', '/')
        
        print(f"Upload folder: {upload_folder}")
        print(f"File path: {file_path}")
        print(f"Normalized: {file_path_normalized}")
        
        # Check if file exists
        full_path = os.path.join(upload_folder, file_path_normalized)
        print(f"Full path: {full_path}")
        print(f"Exists: {os.path.exists(full_path)}")
        
        # Try to serve the file
        return send_from_directory(
            upload_folder,
            file_path_normalized,
            as_attachment=False
        )
    except Exception as e:
        print(f"Error: {str(e)}")
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    app.run(port=5001, debug=True)
