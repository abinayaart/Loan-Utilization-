import requests
import json

# Test the document endpoint
BASE_URL = "http://localhost:5000/api"

print("Testing document file endpoint...")
print(f"Base URL: {BASE_URL}\n")

# First, let's test if the route exists by calling without auth
test_url = f"{BASE_URL}/documents/1/file"
print(f"Testing: {test_url}")

try:
    response = requests.get(test_url)
    print(f"Status Code: {response.status_code}")
    print(f"Response: {response.text[:200]}")
except Exception as e:
    print(f"Error: {e}")

print("\n" + "="*50 + "\n")

# Test with a dummy JWT in query string
test_url_with_jwt = f"{BASE_URL}/documents/1/file?jwt=dummy_token"
print(f"Testing: {test_url_with_jwt}")

try:
    response = requests.get(test_url_with_jwt)
    print(f"Status Code: {response.status_code}")
    print(f"Response: {response.text[:200]}")
except Exception as e:
    print(f"Error: {e}")
