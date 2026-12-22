# Worker review: Python, FastAPI, LLM and RAG

Use for changed Worker code and connected paths, with the common
[maintainability guide](clean-code.md). Inspect `pyproject.toml`, `uv.lock`, runtime
configuration and existing boundaries first. Read only relevant sections; do not
make an unrelated feature depend on RAG or introduce frameworks for hypothetical work.

## Python and request boundaries

- Prefer clear types, domain names and explicit optional/error states. Check mutable
  defaults and shared state lifetimes; type hints alone do not validate external data.
- Pydantic validates/coerces according to configuration. Check constraints, extra fields,
  cross-field invariants and serialization against the actual contract. Use strictness
  where required by the boundary, not as a blanket replacement of existing semantics.
- Routes handle transport/authentication, services coordinate execution, providers own
  external calls and repositories own storage. Keep the Worker independent of Spring's
  domain database and provider-specific response formats out of feature contracts.

## Async execution, failures and resources

- `async def` does not make synchronous I/O or CPU-heavy work nonblocking. Trace direct
  helper calls too; FastAPI's threadpool behavior for sync endpoints does not automatically
  offload arbitrary functions called inside async services. Use the existing bounded
  execution mechanism when required, not unbounded tasks or a process per request.
- Check HTTP clients, database pools and background tasks are owned and closed at the
  right lifecycle boundary, including startup failure and cancellation. Do not create
  a new pool/client per item or share mutable request state across callers.
- Bound connect/read/overall deadlines, concurrency, input/output sizes and retries.
  Respect cancellation; do not swallow it under broad exception handling. Retry only
  appropriate failures with bounded cost and idempotency, not every model error.
- Separate empty/no-context results from provider/database failure. Translate errors at
  a deliberate boundary without leaking tokens, DSNs, private prompts or provider bodies.

## LLM execution and evidence

- Treat user text, diary/context and retrieved documents as untrusted data. Do not let
  them redefine system policy, select unrestricted tools or cross an ownership boundary.
- Validate structured output and business invariants before exposing success. Prompt
  instructions alone do not prove safety, citation correctness or schema compliance.
- Check request/token/context budgets, duplicate calls and paid retry paths. Existing
  timeouts and caller cancellation must remain meaningful when a feature is extended.
- Preserve source qualifications, unofficial translation status and the distinction
  between developmental guidance and medical diagnosis. Inspect no-evidence behavior;
  do not generate confident factual claims solely because retrieval returned Top-K hits.

## PostgreSQL, pgvector and ingestion

- Preserve Worker-owned schema/role separation and migration compatibility. Verify
  transactions, rollback and races with real PostgreSQL when the claim depends on them.
- Check stable IDs, content/model hashes, metadata-only updates, revision conflicts and
  partial failure behavior. Repeated ingestion should not duplicate rows or embed unchanged
  content; publishing/removal semantics must be explicit if introduced.
- Verify embedding model, dimensions and distance metric are compatible at write/read
  boundaries. Validate malformed/nonfinite vectors before persistence or search.
- Filter by source/age/type/ownership as required before ranking/Top-K. Do not filter a
  global Top-K afterward and assume it finds the best eligible records. With approximate
  indexes, inspect their actual filter/recall semantics rather than assuming exact behavior.
- Keep null-age common guidance and benchmark-age fallback semantics intact. Do not use
  a future CDC milestone as a requirement for a younger child. Return immutable source
  identity/version/pages needed to trace evidence.
- Changes to chunking, thresholds or indexes need relevant retrieval evidence; fixture
  SQL correctness does not prove semantic relevance or acceptable production latency.

## Verification

Use `uv sync --locked`, `uv run ruff check .` and focused/full `uv run pytest` as
appropriate for actual code changes. Use mocks for external models in default tests;
real model calls are separately disclosed, bounded and authorized. No paid calls,
production ingestion or database mutation is authorized by a review invocation.
Keep Ragas/evaluation dependencies and execution separate from request handling.
Distinguish unit/HTTP tests, real pgvector mechanics and semantic evaluation; a mock
embedding does not establish Recall@K, answer faithfulness or medical reliability.
Do not require a database suite for a pure prompt wording review without a relevant claim.

## Official references

Apply the APIs supported by the repository's locked versions, not a documentation-led upgrade.

- [Python: asyncio tasks and cancellation](https://docs.python.org/3/library/asyncio-task.html)
- [FastAPI: async and concurrency](https://fastapi.tiangolo.com/async/)
- [FastAPI: lifespan](https://fastapi.tiangolo.com/advanced/events/)
- [Pydantic: models](https://docs.pydantic.dev/latest/concepts/models/)
- [HTTPX: timeouts](https://www.python-httpx.org/advanced/timeouts/)
- [Psycopg: connection pools](https://www.psycopg.org/psycopg3/docs/advanced/pool.html)
- [pgvector: search, filtering and indexes](https://github.com/pgvector/pgvector#filtering)
