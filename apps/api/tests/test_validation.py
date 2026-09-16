from app.services.validation import ValidationService


def test_validation_empty():
    svc = ValidationService()
    res = svc.validate_architecture({"nodes": [], "edges": []})
    assert res.valid == False
