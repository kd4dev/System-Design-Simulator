import networkx as nx

from app.schemas.architecture import (
    ValidationError,
    ValidationResult,
    extract_node_type,
)

# Known terminal/sink components that legitimately store or consume data without outgoing edges
TERMINAL_SINKS = {
    "database",
    "postgresql",
    "mysql",
    "mongodb",
    "dynamodb",
    "cockroachdb",
    "redis",
    "cache",
    "memcached",
    "object-storage",
    "storage",
    "s3",
    "blob",
    "external-api",
    "elasticsearch",
    "kafka",
    "message-queue",
    "notification",
}

TRAFFIC_SOURCES = {"client", "traffic-generator"}


class ValidationService:
    def validate_architecture(self, architecture: dict) -> ValidationResult:
        errors: list[ValidationError] = []
        warnings: list[ValidationError] = []

        nodes = architecture.get("nodes", [])
        edges = architecture.get("edges", [])
        node_ids = {n["id"] for n in nodes if "id" in n}

        if not nodes:
            errors.append(ValidationError(severity="error", message="Architecture has no nodes"))
            return ValidationResult(valid=False, errors=errors, warnings=warnings)

        has_client = any(extract_node_type(n) in TRAFFIC_SOURCES for n in nodes)
        if not has_client:
            warnings.append(
                ValidationError(
                    severity="warning",
                    message="No client / traffic generator node detected (traffic will default to first reachable node)",
                    suggestion="Add a Client node and wire it to your entry-point service or load balancer.",
                )
            )

        target_counts = {n_id: 0 for n_id in node_ids}
        source_counts = {n_id: 0 for n_id in node_ids}
        graph = nx.DiGraph()
        for n_id in node_ids:
            graph.add_node(n_id)

        for e in edges:
            src = e.get("source")
            tgt = e.get("target")
            if src not in node_ids:
                errors.append(
                    ValidationError(
                        severity="error",
                        message=f"Edge references unknown source {src}",
                        edgeId=e.get("id"),
                    )
                )
            else:
                source_counts[src] += 1

            if tgt not in node_ids:
                errors.append(
                    ValidationError(
                        severity="error",
                        message=f"Edge references unknown target {tgt}",
                        edgeId=e.get("id"),
                    )
                )
            else:
                target_counts[tgt] += 1

            if src in node_ids and tgt in node_ids:
                if src == tgt:
                    warnings.append(
                        ValidationError(
                            severity="warning",
                            message=f"Self-loop edge detected on node {src}",
                            nodeId=src,
                            edgeId=e.get("id"),
                            suggestion="Remove the self-referencing connection to avoid feedback loops.",
                        )
                    )
                graph.add_edge(src, tgt)

        if not nx.is_directed_acyclic_graph(graph):
            warnings.append(
                ValidationError(
                    severity="warning",
                    message="Cyclic routing detected in architecture graph",
                    suggestion="Remove circular dependencies so traffic flows cleanly from entry points to downstream storage.",
                )
            )

        for n in nodes:
            n_id = n["id"]
            comp_type = extract_node_type(n)
            in_degree = target_counts[n_id]
            out_degree = source_counts[n_id]

            if comp_type in TRAFFIC_SOURCES:
                if out_degree == 0:
                    warnings.append(
                        ValidationError(
                            severity="warning",
                            message="Client node does not send traffic anywhere (connect it to a Load Balancer, Gateway, or Service)",
                            nodeId=n_id,
                        )
                    )
                continue

            if comp_type in TERMINAL_SINKS:
                if in_degree == 0 and out_degree == 0:
                    warnings.append(
                        ValidationError(
                            severity="warning",
                            message="Component is disconnected (no incoming queries or traffic)",
                            nodeId=n_id,
                        )
                    )
                elif in_degree == 0:
                    warnings.append(
                        ValidationError(
                            severity="warning",
                            message="Component is unreachable (no incoming queries from a service or gateway)",
                            nodeId=n_id,
                        )
                    )
                continue

            if in_degree == 0 and out_degree == 0:
                warnings.append(
                    ValidationError(
                        severity="warning",
                        message="Node is disconnected from the architecture (no incoming or outgoing connections)",
                        nodeId=n_id,
                    )
                )
            elif in_degree == 0:
                warnings.append(
                    ValidationError(
                        severity="warning",
                        message="Node has no incoming traffic (unreachable from client or upstream service)",
                        nodeId=n_id,
                    )
                )
            elif out_degree == 0:
                warnings.append(
                    ValidationError(
                        severity="warning",
                        message="Service does not forward traffic anywhere (connect it to downstream services, database, or cache)",
                        nodeId=n_id,
                    )
                )

        return ValidationResult(valid=len(errors) == 0, errors=errors, warnings=warnings)
