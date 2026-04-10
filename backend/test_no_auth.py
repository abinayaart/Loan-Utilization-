import requests

url = "http://localhost:5000/api/documents/1/file"
print(f"Testing: {url}\n")

try:
    response = requests.get(url, allow_redirects=False)
    print(f"Status Code: {response.status_code}")
    print(f"Content-Type: {response.headers.get('Content-Type', 'N/A')}")
    print(f"Content-Length: {response.headers.get('Content-Length', 'N/A')}")
    
    if response.status_code == 200:
        print("\n✅ SUCCESS! Document is accessible without authentication")
    else:
        print(f"\n❌ Error: {response.text[:200]}")
except Exception as e:
    print(f"Error: {e}")
