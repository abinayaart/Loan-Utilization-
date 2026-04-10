from app import create_app

app = create_app()

print("All registered routes:")
for rule in app.url_map.iter_rules():
    if 'repayment' in str(rule):
        print(f"{rule.endpoint}: {rule} - {', '.join(rule.methods)}")
