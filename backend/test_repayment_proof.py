import requests

# Test endpoint for repayment proof
url = "http://localhost:5000/api/underwriter/repayments/1/proof"

try:
    response = requests.get(url)
    print(f"\nStatus Code: {response.status_code}")
    
    if response.status_code == 200:
        print(f"Content-Type: {response.headers.get('Content-Type')}")
        print(f"Content-Length: {response.headers.get('Content-Length')}")
        print("\n✅ SUCCESS! Repayment proof is accessible")
    else:
        print(f"Error: {response.text}")
        print("\n❌ FAILED to access repayment proof")
except Exception as e:
    print(f"\n❌ Exception: {str(e)}")
