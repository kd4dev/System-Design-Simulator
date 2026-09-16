from app.schemas.architecture import ValidationError, ValidationResult


class ValidationService:
    def validate_architecture(self, architecture: dict) -> ValidationResult:
        errors = []
        warnings = []
        
        nodes = architecture.get("nodes", [])
        edges = architecture.get("edges", [])
        node_ids = {n["id"] for n in nodes}
        
        if not nodes:
            errors.append(ValidationError(severity="error", message="Architecture has no nodes"))
            return ValidationResult(valid=False, errors=errors, warnings=warnings)
            
        has_client = any(n.get("type") == "client" for n in nodes)
        if not has_client:
            warnings.append(ValidationError(severity="warning", message="No client/entry point detected"))
            
        # Check edges
        target_counts = {n_id: 0 for n_id in node_ids}
        source_counts = {n_id: 0 for n_id in node_ids}
        
        for e in edges:
            src = e.get("source")
            tgt = e.get("target")
            if src not in node_ids:
                errors.append(ValidationError(severity="error", message=f"Edge references unknown source {src}", edgeId=e.get("id")))
            else:
                source_counts[src] += 1
                
            if tgt not in node_ids:
                errors.append(ValidationError(severity="error", message=f"Edge references unknown target {tgt}", edgeId=e.get("id")))
            else:
                target_counts[tgt] += 1
                
        # Check disconnected
        for n in nodes:
            n_id = n["id"]
            n_type = n.get("type")
            if n_type != "client" and target_counts[n_id] == 0:
                warnings.append(ValidationError(severity="warning", message="Node is unreachable", nodeId=n_id))
            if n_type != "database" and source_counts[n_id] == 0 and target_counts[n_id] > 0:
                warnings.append(ValidationError(severity="warning", message="Node does not send traffic anywhere", nodeId=n_id))
                
        valid = len(errors) == 0
        return ValidationResult(valid=valid, errors=errors, warnings=warnings)
