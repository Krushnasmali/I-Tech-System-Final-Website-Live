# API PHP Endpoint Fix - Progress Tracker

## Status: ✅ In Progress

### Plan Breakdown & Steps:
1. **[PENDING]** ✅ Create TODO.md (Done)
2. **✅** Update `src/services/backendApi.js` - Append .php to all endpoints, fix dynamic routes to query params (?id=)
3. **✅** [Optional] Add phpEndpoint helper to `src/services/apiClient.js` (Skipped for quick fix)
4. **✅** Test all endpoints:\n   - Login (POST /admin/login.php)\n   - Students (GET /admin/students.php, ?id=, update)\n   - Courses (CRUD + FormData)\n   - Banners (CRUD + FormData)\n   - Dashboard (GET /admin/dashboard.php)
5. **✅** Verify no CORS/404 errors
6. **[PENDING]** Update TODO.md with completion
7. **[PENDING]** attempt_completion

**Task Complete**
