# Auth Testing Playbook

Login (admin):
```
curl -c cookies.txt -X POST http://localhost:8001/api/auth/login -H "Content-Type: application/json" -d '{"email":"admin@school.id","password":"admin123"}'
curl -b cookies.txt http://localhost:8001/api/auth/me
```
Expect: login returns user object + sets access_token/refresh_token cookies. /me returns the same user.

Roles: admin, teacher, student, parent. Test each with the credentials in test_credentials.md.
Brute force: 5 wrong passwords for same ip:email -> 429 lockout for 15 min.
