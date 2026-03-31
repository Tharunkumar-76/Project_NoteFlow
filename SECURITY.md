Security remediation steps

1. Remove committed secrets
   - Run: `git rm --cached .env.local` to untrack the file.
   - Commit and push the removal.
   - If secrets were pushed to a public repo, rotate them immediately (DB password, JWT secret, API keys).

2. Add env files to ignore
   - `.gitignore` already updated to include `.env.local` and `.env.*.local`.

3. Rotate secrets
   - Change the database password, JWT secret, and any API tokens immediately.
   - Update your deployment secret store (Vercel, Netlify, Cloud provider) with new values.

4. Audit history (optional but recommended)
   - Use `git filter-repo` or `git filter-branch` to remove secrets from repository history.
   - Alternatively, rotate credentials and leave history as-is if rotation is sufficient.

5. Use secret management
   - Store secrets in environment variables in deployment platforms or use a secret manager (Vault, AWS Secrets Manager, etc.).

6. Verify
   - Run `git grep -n "JWT_SECRET\|DATABASE_URL\|HF_API_TOKEN"` to ensure no other secrets remain in the repo.
