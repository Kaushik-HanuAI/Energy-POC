"""Reference transformer for an already-approved HanuAI partner feed.

Run with Python 3.10+ to execute synthetic acceptance checks. No external
packages, network calls or persistent storage are used. Upstream production
services must authenticate the recipient and fetch a verified, current grant,
confirm active project/asset membership, aggregate and classify telemetry,
resolve the managed token key, and audit and authorize each delivery.
"""

import base64
import hashlib
import hmac
import json
import re
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone

UTC = timezone.utc
ID = re.compile(r"[A-Za-z0-9][A-Za-z0-9_.-]{0,95}", re.ASCII)
BANDS = {
    "generation": frozenset({"zero", "low", "normal", "high"}),
    "availability": frozenset({"down", "degraded", "available"}),
    "battery_state_of_charge": frozenset({"low", "normal", "high"}),
}
QUALITY = frozenset({"validated", "estimated", "incomplete"})
INPUT_FIELDS = frozenset({
    "client_id", "project_id", "item_id", "time_bucket_utc",
    "metric", "value_band", "quality",
})


class FeedPolicyError(ValueError):
    """The input or scope is unsuitable for external release."""


@dataclass(frozen=True)
class VerifiedGrant:
    recipient_id: str
    purpose: str
    environment: str
    grant_id: str
    client_id: str
    project_id: str
    allowed_items: frozenset[str]
    allowed_metrics: frozenset[str]
    expires_at: datetime


def own_id(value: object) -> str:
    if not isinstance(value, str) or not ID.fullmatch(value):
        raise FeedPolicyError("Invalid identifier.")
    return value


def utc_time(value: object) -> datetime:
    if not isinstance(value, datetime) or value.utcoffset() != timedelta(0):
        raise FeedPolicyError("UTC datetime required.")
    return value


def scoped_token(key: bytes, context: tuple[str, ...], *path: str) -> str:
    message = json.dumps(
        ("hanuai-partner-feed-v1", *context, *path),
        ensure_ascii=True,
        separators=(",", ":"),
    ).encode("ascii")
    digest = hmac.new(key, message, hashlib.sha256).digest()[:20]
    return base64.urlsafe_b64encode(digest).decode("ascii").rstrip("=")


def partner_event(
    normalized: dict,
    grant: VerifiedGrant,
    *,
    token_key: bytes,
    key_version: str,
    epoch: str,
    now: datetime,
) -> dict:
    """Produce a partner-safe payload or deny the entire event.

    The example expects an upstream-generated 15-minute aggregate.
    Free text, exact timestamps, raw values and extra fields are denied.
    The input grant must come from the trusted authorization service, never
    from a request body. Use a fresh entitlement check for every delivery.
    """
    if not isinstance(token_key, bytes) or len(token_key) < 32:
        raise FeedPolicyError("A managed key of at least 32 bytes is required.")
    now = utc_time(now)
    if now >= utc_time(grant.expires_at):
        raise FeedPolicyError("Grant is expired.")
    if not isinstance(normalized, dict) or normalized.keys() != INPUT_FIELDS:
        raise FeedPolicyError("Unexpected or missing input fields.")

    client = own_id(normalized["client_id"])
    project = own_id(normalized["project_id"])
    item = own_id(normalized["item_id"])
    if (client, project) != (grant.client_id, grant.project_id) or item not in grant.allowed_items:
        raise FeedPolicyError("Asset is outside the approved scope.")

    metric = own_id(normalized["metric"])
    band = own_id(normalized["value_band"])
    quality = own_id(normalized["quality"])
    if metric not in grant.allowed_metrics or metric not in BANDS:
        raise FeedPolicyError("Metric is outside the approved scope.")
    if band not in BANDS[metric] or quality not in QUALITY:
        raise FeedPolicyError("Invalid classification or precision.")

    bucket = utc_time(normalized["time_bucket_utc"])
    if bucket.minute % 15 or bucket.second or bucket.microsecond:
        raise FeedPolicyError("Expected a 15-minute UTC aggregate bucket.")
    if bucket + timedelta(minutes=15) > now:
        raise FeedPolicyError("Bucket must be complete before release.")

    context = tuple(map(own_id, (
        grant.environment, grant.recipient_id, grant.purpose,
        grant.grant_id, client, project, key_version, epoch,
    )))
    return {
        "schema_version": 1,
        "client_token": scoped_token(token_key, context, "client", client),
        "project_token": scoped_token(token_key, context, "project", client, project),
        "item_token": scoped_token(token_key, context, "item", client, project, item),
        "time_bucket_utc": bucket.strftime("%Y-%m-%dT%H:%M:00Z"),
        "metric": metric,
        "value_band": band,
        "quality": quality,
        "key_version": key_version,
    }


def self_test() -> dict:
    """Return one fictional event after checking scope and deny rules."""
    from dataclasses import replace

    now = datetime(2026, 12, 6, 12, tzinfo=UTC)
    source = {
        "client_id": "fictional-client",
        "project_id": "fictional-project",
        "item_id": "fictional-inverter",
        "time_bucket_utc": now - timedelta(minutes=15),
        "metric": "generation",
        "value_band": "normal",
        "quality": "validated",
    }
    grant = VerifiedGrant(
        recipient_id="fictional-oem", purpose="technical-support",
        environment="synthetic", grant_id="grant-v1",
        client_id=source["client_id"], project_id=source["project_id"],
        allowed_items=frozenset({source["item_id"]}),
        allowed_metrics=frozenset({"generation"}),
        expires_at=now + timedelta(hours=1),
    )
    opts = {
        "token_key": b"synthetic-test-key-not-for-production",
        "key_version": "test-key-v1", "epoch": "epoch-1", "now": now,
    }
    event = partner_event(source, grant, **opts)
    assert event == partner_event(source, grant, **opts)
    assert not ({"client_id", "project_id", "item_id"} & event.keys())
    assert len({event["client_token"], event["project_token"], event["item_token"]}) == 3
    variants = [
        partner_event(source, replace(grant, recipient_id="another-oem"), **opts),
        partner_event(source, replace(grant, purpose="another-purpose"), **opts),
        partner_event(source, replace(grant, grant_id="grant-v2"), **opts),
        partner_event(
            dict(source, project_id="second-project"),
            replace(grant, project_id="second-project"), **opts,
        ),
        partner_event(
            dict(source, client_id="second-client"),
            replace(grant, client_id="second-client"), **opts,
        ),
        partner_event(source, grant, **dict(opts, epoch="epoch-2")),
        partner_event(source, grant, **dict(opts, key_version="test-key-v2")),
    ]
    for alternative in variants:
        for field in ("client_token", "project_token", "item_token"):
            assert event[field] != alternative[field]

    denied = [
        (dict(source, name="private"), grant),
        (dict(source, project_id="wrong-project"), grant),
        (dict(source, item_id="wrong-item"), grant),
        (dict(source, value_band="32.5 MW"), grant),
        (dict(source, metric="availability"), grant),
        (dict(source, time_bucket_utc=now), grant),
        (dict(source, time_bucket_utc=now - timedelta(minutes=22)), grant),
        (source, replace(grant, expires_at=now)),
    ]
    for data, scope in denied:
        try:
            partner_event(data, scope, **opts)
        except FeedPolicyError:
            continue
        raise AssertionError("Expected fail-closed behavior.")
    return event


if __name__ == "__main__":
    print(json.dumps(self_test(), indent=2))
