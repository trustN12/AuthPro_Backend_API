# AuthPro

Tech Stacks :  Node.js, Express.js, Mongoose, Mongodb atlas, bcrypt, cors, helmet, nodemailer, JWT, Brevo


----------------
----------------
    PHASE-3 
----------------
----------------

## What is bcrypt?
- We should never save a user's original password directly in MongoDB.
When the user logs in, bcrypt compares the submitted password with the stored hash.

## What is JWT?
- JWT stands for JSON Web Token.

It is a token that allows our backend to identify an authenticated user.

- We will use two tokens:
 
Token	          Purpose	                     Lifetime
-----           -------                      --------
Access token   	Access protected APIs	       15 minutes
Refresh token	  Obtain a new access token	   7 days

- When an access token expires, the client can use its refresh token to obtain a new pair of tokens without asking the user to log in again.


# Install auth packages
- npm install bcryptjs jsonwebtoken

# We are installing:
- bcryptjs — password hashing.
- jsonwebtoken — creating and verifying JWT tokens.
We'll use bcryptjs because it is straightforward to install and works well for this learning project.



# Create the following files:

AUTHPRO/
│
├── src/
│   ├── config/
│   │   └── db.js
│   │
│   ├── controllers/
│   │   └── auth.controller.js
│   │
│   ├── models/
│   │   └── user.model.js
│   │
│   ├── routes/
│   │   └── auth.routes.js
│   │
│   ├── middlewares/
│   │   └── auth.middleware.js
│   │
│   ├── utils/
│   │   └── token.js
│   │
│   ├── app.js
│   └── server.js
│
├── .env
├── .gitignore
└── package.json




## Configure JWT environment variables

ACCESS_TOKEN_SECRET=YOUR_ACCESS_TOKEN_SECRET
REFRESH_TOKEN_SECRET=YOUR_REFRESH_TOKEN_SECRET

ACCESS_TOKEN_EXPIRES_IN=15m
REFRESH_TOKEN_EXPIRES_IN=7d

## Generate secure secrets

- openssl rand -hex 32

:bangbang: Run it twice.Use the first generated value for ACCESS_TOKEN_SECRET and the second for REFRESH_TOKEN_SECRET.

-------------------------
-------------------------

refreshTokenHash: {
  type: String,
  select: false,
}


#### We will store a hash of the refresh token instead of storing the original refresh token. This makes our refresh-token storage safer if the database is exposed.
-------------------------
-------------------------



## API — Get Current User ##

--> API 3 — Get Current User <--

URL: http://localhost:5001/api/v1/auth/me

In Postman:
1. Open the Authorization tab.
2. Select Bearer Token.
3. Paste your access token.
4. Click Send.


## Expected response:

{
  "success": true,
  "user": {
    "id": "YOUR_USER_ID",
    "name": "Nabarun Biswas",
    "email": "nabarun@example.com",
    "role": "user",
    "isEmailVerified": false
  }
}

--> Sending the same request without a token <--

# You should receive:
{
  "success": false,
  "message": "Access token is required"
}



**** This confirms that our protected route is working. ****



## API — Refresh Access Token ##

-- POST: Refresh token

URL: http://localhost:5001/api/v1/auth/refresh-token


- JSON
{
  "refreshToken": "YOUR_CURRENT_REFRESH_TOKEN"
}



- Expected Response
{
  "success": true,
  "message": "Tokens refreshed successfully",
  "tokens": {
    "accessToken": "NEW_ACCESS_TOKEN",
    "refreshToken": "NEW_REFRESH_TOKEN"
  }
}


**** Important: The old refresh token is replaced. Use the new refresh token for your next refresh request. ****




## API — Logout ##
- POST: Logout

URL: http://localhost:5001/api/v1/auth/logout

--> JSON <--
{
  "refreshToken": "YOUR_LATEST_REFRESH_TOKEN"
}

--> EXPECTED RESPONSE <--
{
  "success": true,
  "message": "Logout successful"
}


**** 
The stored refresh-token hash is removed. The old refresh token can no longer be used to obtain new tokens.

## Note: The already-issued access token remains valid until it expires. Immediate access-token revocation would require an additional mechanism.
****




## Authentication API summary ##
Method	  Endpoint	         Purpose
------    --------           --------
POST	    /register	         Register a user
POST	    /login	           Login
GET	      /me	               Get current user
POST	    /refresh-token	   Rotate tokens
POST	    /logout	           Invalidate refresh token


## FULL ENDPOINTS ##
- POST   /api/v1/auth/register
- POST   /api/v1/auth/login
- GET    /api/v1/auth/me
- POST   /api/v1/auth/refresh-token
- POST   /api/v1/auth/logout




-------------
-------------
## PHASE 4 ##
-------------
-------------

# Email verification system

1. Choose and configure a real email provider.
2. Install Nodemailer and configure SMTP.
3. Create an email service.
4. Generate secure email verification tokens.
5. Update the User model.
6. Send a verification email after registration.
7. Verify the email using a link.
8. Resend the verification email securely.
9. Test everything using Postman and a real inbox.



# Brevo SMTP

- Send real verification emails.
- Send password-reset links.
- Connect directly with Nodemailer.
- No Gmail App Password required.
- Verify an eligible sender address through Brevo.


## -> Open Brevo.

## -> Create a free account.

## -> Complete account verification.

## -> Open Settings → Senders, Domains & Dedicated IPs.

## -> Try adding your Gmail address as a sender and follow the verification instructions.

## -> Open SMTP & API → SMTP and generate your SMTP key if SMTP access is available.







# Email Configuration
--> STORE INTO .ENV FILE <--

SMTP_HOST=smtp-relay.brevo.com
SMTP_PORT=587
SMTP_USER=your_brevo_smtp_login
SMTP_PASS=YOUR_GENERATED_SMTP_KEY

# Sender details
EMAIL_FROM=AuthPro <your_verified_sender_email>

# Testing recipient
TEST_EMAIL=your_personal_email@gmail.com





# Install the packages

- npm install nodemailer express-rate-limit

-------------------------------------------------
**** nodemailer sends emails.****

**** express-rate-limit will help protect email verification and 
password recovery endpoints from repeated requests.****
--------------------------------------------------




---> PROJECT STURCTURE <---

src/
│
├── config/
│   ├── db.js
│   └── mail.js
│
├── controllers/
│   ├── auth.controller.js
│   ├── email.controller.js
│   ├── password.controller.js
│   └── session.controller.js
│
├── middlewares/
│   ├── auth.middleware.js
│   ├── role.middleware.js
│   └── rateLimit.middleware.js
│
├── models/
│   ├── user.model.js
│   └── session.model.js
│
├── routes/
│   ├── auth.routes.js
│   ├── email.routes.js
│   ├── password.routes.js
│   └── session.routes.js
│
├── utils/
│   ├── token.js
│   └── emailTemplates.js
│
├── app.js
└── server.js





# How the security system will work
Registration and email verification
1. New user registers.
2. Server saves the user as isEmailVerified: false.
3. Server generates a secure random verification token and stores only its hash.
4. User receives a verification link by email.
5. User clicks the link and the server verifies the token.
6. User's email becomes verified.

Password recovery
1. User requests a password reset.
2. Server sends a time-limited reset link.
3. User opens the link and enters a new password.
4. Server hashes the new password and invalidates existing sessions.



## Now create two files ##

- src/config/mail.js

- src/scripts/test-email.js


then run -> node src/scripts/test-email.js and
you will get 
Email accepted by Brevo!
Message ID: <some-message-id>

**** This confirms SMTP accepted the message. Check your recipient inbox and spam folder to confirm actual delivery. ****




---------------------- ----------------------
---------------------- ----------------------


## Our goal is to ensure that:
- Every user gets a unique verification token.
- MongoDB stores only the hashed token, never the original token.
- The verification link expires after 24 hours.
- The same verification link cannot be reused.






## Understand the security architecture ##
--> This is how our verification system will work:

Original verification token Generated by Node.js crypto
⬇
SHA-256 hashing

-- Email --
Original token -> Sent to the user's inbox through Brevo.

-- MongoDB --
Hashed token -> Stored in the user's document.



## When the user clicks the link:
1. Backend receives the original token.
2. Backend hashes it again.
3. Backend compares the new hash with MongoDB.
4. Backend checks whether the token has expired.
5. Backend verifies the email and clears the token fields.


-- This way, if someone gets read access to your database, they cannot directly use the stored verification token.



**** 
## Your user.model.js should now contain:
- isEmailVerified
- emailVerificationTokenHash
- emailVerificationTokenExpires

## Your token.js should contain:
- generateAccessToken()
- generateRefreshToken()
- hashToken()
- generateTokenPair()
- generateEmailVerificationToken()
****




## when someone registers in AuthPro:
1. Their account will be created in MongoDB.
2. A secure verification token will be generated.
3. Only the hashed token will be saved in MongoDB.
4. The original token will be sent to their email through Brevo.
5. They will receive a verification link.


**** Important security decision: A newly registered user will not receive access and refresh tokens until their email is verified. After verification, they can log in normally. ****




## Create the verification email template


## Add your backend URL to .env ##
-- Your backend is currently running on port 5001.

Add: API_BASE_URL=http://localhost:5001



## Your email verification link will eventually look like this:
http://localhost:5001/api/v1/auth/verify-email/UNIQUE_TOKEN


## Understand the important changes
        Code	                                     Purpose
--------------------------                   ------------------------------
bcrypt.hash()	                           Protects the user's password
generateEmailVerificationToken()	       Creates a random token
hashedToken	                             Stored in MongoDB
verificationToken	                       Sent through email
User.create()	                           Creates the account
sendEmail()	                             Sends the verification email
HTTP 201	                               Registration successful

## Notice that we no longer generate login tokens inside registration. The user must verify their email and then log in.



## In Postman:##
POST: Register a new user

- http://localhost:5001/api/v1/auth/register

Headers --> Content-Type: application/json

Body → raw → JSON

{
  "name": "Test User",
  "email": "your_test_email@gmail.com",
  "password": "TestPassword@123"
}


Replace the email with an inbox you can access.

Expected response:
{
  "success": true,
  "message": "Registration successful! Please check your email to verify your account.",
  "user": {
    "id": "YOUR_MONGODB_USER_ID",
    "name": "Test User",
    "email": "your_test_email@gmail.com",
    "role": "user",
    "isEmailVerified": false
  }
}


**** Then check your inbox and spam folder. ****



## Build the secure email verification endpoint ##

Currently, a user can receive a verification email, but clicking the link does not yet verify their account.

We are going to implement:
1. Receive the verification token from the URL.
2. Hash the received token using SHA-256.
3. Find the matching user in MongoDB.
4. Check whether the token has expired.
5. Mark the user's email as verified.
6. Delete the verification token from the database.
7. Prevent unverified users from logging in.




## Our verification flow ##

User clicks email verification link

⬇

Backend receives original token

⬇

SHA-256 hash + MongoDB lookup

⬇

Check token expiry

⬇

Email successfully verified ✅







## Add the verification page controller ##
- We will use two requests instead of verifying immediately when someone opens the email link.

- Why? Some email providers automatically open links to scan for malicious content. We don't want an automatic scanner to verify the user's account without their action.


## Why do we clear the token after verification?

- Because verification links should be single-use. Once a user successfully verifies their email, the token must not work again.





-------------
-------------
## PHASE 5 ##
-------------
-------------


## Role-Based Access Control (RBAC) ##
- RBAC means different users get different permissions.

# For example:
- User role	Permissions
- User	Access user dashboard
- Admin	Access admin dashboard
- Guest	Cannot access protected dashboards

## Understand the middleware order
{
protect,
authorizeRoles("admin"),
}

- protect checks whether the user has a valid access token.
- authorizeRoles("admin") checks whether that user is an admin.
- If both checks pass, the dashboard response is returned.

Expected API endpoint:
GET http://localhost:5001/api/v1/admin/dashboard

A normal user should receive 403 Forbidden. An admin should receive 200 OK.

## User routes ##

# How it works
- protect checks the JWT access token.
- authorizeRoles("user") allows only regular users.
- Admin accounts cannot access this user-only endpoint.


## Test Role-Based Access Control ##
We need two accounts:
- A verified normal user.
- A verified admin user.




## Test 1 — User accessing User Dashboard
Method: GET
URL: http://localhost:5001/api/v1/user/dashboard


- In Postman:
1. Open the Authorization tab.
2. Select Bearer Token.
3. Paste the access token from your successful login.
4. Click Send.

- Expected: 200 OK

- JSON:
{
  "success": true,
  "message": "Welcome to the User Dashboard!",
  "user": {
    "id": "YOUR_USER_ID",
    "role": "user"
  }
}

## Test 2 — User accessing Admin Dashboard
Method: GET
URL: http://localhost:5001/api/v1/admin/dashboard


- Use the same user access token.

- Expected: 403 Forbidden

- JSON:
{
  "success": false,
  "message": "You do not have permission to access this resource."
}


## Test 3 — Access without a token
Try either dashboard endpoint without a Bearer token.
- Expected: 401 Unauthorized
Your authentication middleware should reject the request.



       Test	                      Expected result	          Status
----------------------         --------------------       ----------
User → User Dashboard	                200 OK	              Passed
User → Admin Dashboard	           403 Forbidden	          Passed
No token → Protected Dashboard	   401 Unauthorized	        Passed



## Create and test an Admin account

-- Register a new account

In Postman:

Method: POST

- URL: http://localhost:5001/api/v1/auth/register


Body → raw → JSON

{
  "name": "AuthPro Admin",
  "email": "your-admin-test-email@example.com",
  "password": "AdminTest123"
}


## Use an email address you can access.

Step 1 — Verify the admin email
Open the verification email and complete email verification.

Step 2 — Stop here
Do not try to log in as admin yet. Registration automatically assigns the user role.

We'll safely promote this test account to admin directly in MongoDB, then test its permissions.



## Change the test account's role
Open MongoDB Atlas in your browser.
1. Open your AuthProCluster.
2. Click Browse Collections.
3. Open database: authpro.
4. Open collection: users.
5. Find the document belonging to your admin test email.


You should see something similar to:
{
  "_id": "your-user-id",
  "name": "AuthPro Admin",
  "email": "your-admin-test-email@example.com",
  "role": "user",
  "isEmailVerified": true
}


# Edit the document
Click the edit/pencil icon and change only:

- "role": "user"

to:

-  "role": "admin"


Save the document.

----------------- -------------------

## Advanced Authentication & Security

----------------- -------------------




# Phase A — Multi-device sessions #

1. Login from multiple devices
2. Store separate sessions in MongoDB
3. Independent refresh-token rotation
4. Logout from one device
5. Logout from all devices
6. Track IP address and user agent


# Phase B — Password recovery #
7. Forgot password API
8. Reset password using a secure, one-time token

# Phase C — Final security hardening #
- Access-token and refresh-token security
- Rate limiting improvements
- Input validation
- Secure error handling
- Session expiration and revocation
- Security headers and CORS review
- Production environment configuration
- Testing and documentation



## Multi-device session management ##

**** Security decision: We will never store raw refresh tokens in MongoDB. We'll also bind refresh tokens to individual session IDs so one device cannot refresh another device's session. ****


## Understand the new JWT structure ##

Your new refresh token will contain claims similar to:
{
  "sub": "USER_ID",
  "sid": "SESSION_ID",
  "iat": 1796400000,
  "exp": 1797004800
}


- sub identifies the user.
- sid identifies the particular device session.
- iat identifies when the token was issued.
- exp identifies when it expires.

The token is signed, so clients cannot change the session ID without invalidating its signature.


## Test this step
1. Save the file.
2. Restart your server.
3. In Postman, send a POST request to:
   
  URL: http://localhost:5001/api/v1/auth/login

4. Use the email and password of your verified test account.
You should receive an access token, a refresh token, and a session object.

- Then log in again using the same account. You should receive a different session ID and different refresh token.



## Update the refresh-token controller
Now we’ll make refresh tokens independent. When Device A refreshes its token, Device B’s session must remain unchanged.



## Test in Postman
First, log in and copy the refresh token from the response.

## Test 1 — Refresh successfully
- Method: POST
- URL: http://localhost:5001/api/v1/auth/refresh-token
- Body → raw → JSON:
{
  "refreshToken": "PASTE_YOUR_REFRESH_TOKEN_HERE"
}


Expected: 200 OK with a new access token and refresh token.

## Test 2 — Try the old refresh token again

Send the same request again with the original refresh token.

Expected: 401 Unauthorized. The old token should no longer work because its hash has been replaced.

## Test 3 — Refresh using another device's token

Log in again to create a second session. Refresh using that second login's refresh token. It should also return 200 OK, independently of the first session.



## Update logout for one device
We’ll make logout revoke only the session associated with the refresh token you submit. Other logged-in devices will remain active.

Test in Postman
Send:
- Method: POST
- URL: http://localhost:5001/api/v1/auth/logout
- Body → raw → JSON:
{
  "refreshToken": "PASTE_DEVICE_A_REFRESH_TOKEN"
}


Expected: 200 OK.

Then try refreshing Device A's old refresh token. It should return 401.




## Make logout effective immediately
Now we'll update the authentication middleware. Every protected API request will check whether the JWT's session still exists and is active. This means a revoked session cannot continue using its access token.


## Test immediate logout ##
Use two separate logins for the same account.
1. Log in as Device A and save its access token and refresh token.
2. Log in as Device B and save its tokens.
3. Use Device A's refresh token to call /api/v1/auth/logout.
4. Call GET http://localhost:5001/api/v1/auth/me using Device A's old access token.
5. Call the same endpoint using Device B's access token.

## Expected results:
     Test	                 Expected
---------------          -------------    
Device A logout	             200
Device A /me	               401
Device B /me	               200

- Use the Authorization header with Bearer YOUR_ACCESS_TOKEN.

Important: Tokens created before this session-based update don't contain a session ID. They will no longer work on protected routes. Log in again to get fresh tokens.




## Logout from all devices ##

# Test in Postman
1. Log in from Device A.
2. Log in again from Device B.
3. Copy Device B's access token.
4. Send this request:

# POST: Logout all devices

http://localhost:5001/api/v1/auth/logout-all

Authorization → Bearer Token → Device B access token.

Expected response:
{
  "success": true,
  "message": "You have been logged out from all devices.",
  "data": {
    "revokedSessions": 2
  }
}


The number 2 is an example; your actual count depends on active sessions.


## Phase B — Password Recovery ##

1. Forgot Password
   User enters their registered email address.

2. Generate Reset Token
   Backend creates a random token and stores only its hash.

3. Send Reset Email
   User receives a password reset link.

4. Reset Password
   User submits a new password with the reset token.

5. Revoke Existing Sessions
   All devices are logged out after a successful password reset.


   ## What we created
- A professional password reset email.
- A reset button.
- A 15-minute expiry message.
- HTML escaping for user-provided names.
- Both plain-text and HTML email versions.


PASSWORD RESET URL ADDED TO THE .ENV FILE


PASSWORD_RESET_URL=http://localhost:5173/reset-password


Your two new API endpoints will be:
Method	                Endpoint
--------              -------------
POST	         /api/v1/password/forgot-password
POST	         /api/v1/password/reset-password


## FINAL SECURITY HARDENING

1. Rate limiting for sensitive APIs.
2. Input validation and sanitization.
3. Environment variable validation.
4. MongoDB and JWT security.
5. Error handling and logging.
6. Security testing.



# Add security against NoSQL injection
We'll use express-mongo-sanitize to protect MongoDB queries from malicious operators such as $gt and $ne.

## Install the package: 
Run this in your VS Code terminal:
- npm install express-mongo-sanitize


## ADD request validation
Now we'll validate incoming data before it reaches your controllers.

We'll use express-validator to check email formats, password length, and required fields.

# Install the package
Run:
- npm install express-validator

## Create:
src/middlewares/validation.middleware.js



## Test
Try sending invalid data:
     API	               Invalid input	                   Expected
  -----------        --------------------------           -----------
Register	               Invalid email	                       400
Register	         Password shorter than 8 characters 	       400
Login	                   Invalid email	                       400
Forgot password	         Invalid email	                       400
Reset password	         Invalid token format	                 400



 ## REDIS & DOCKER ##

 # Check your development environment

Command 1
docker --version


Command 2
docker compose version


Command 3
redis-server --version



IF DOCKER INSTALLED THEN OPEN DOCKER

- docker info

THEN

- docker run -d \
  --name authpro-redis \
  -p 6379:6379 \
  --restart unless-stopped \
  redis:7-alpine

THEN ->>

## Check running containers
- docker ps

## TEST REDIS CONNECTION
- docker exec -it authpro-redis redis-cli ping

## EXPECTED OUTPUT:
PONG

## Install ioredis in AuthPro
Now we'll connect Redis with your Node.js application.

- What is ioredis?
>> ioredis is a Node.js library that allows your application to communicate with Redis.

For example:
await redis.set("username", "Nabarun");
const name = await redis.get("username");


**** Redis stores the value, and Node.js can retrieve it. ****



## NOW INSTALL

- npm install ioredis


## VERIFY IT
- npm list ioredis


## Configure Redis connection

## Update .env
Open your project's .env file.

Add this line:
REDIS_URL=redis://127.0.0.1:6379


Your Redis connection details are:
- Host: 127.0.0.1
- Port: 6379
- Database: 0 (default)


## Update src/config/env.js
- Find your existing envSchema.

- Add this property inside z.object({ ... }):

REDIS_URL: z
  .string()
  .url("REDIS_URL must be a valid URL")
  .default("redis://127.0.0.1:6379"),


For example, place it after MONGODB_URI.

This means Zod will validate the Redis URL when AuthPro starts.



-----

Phase 1 — Complete all 4 security tasks
- [ ] Task 1: Add a unique partial index for pendingEmail.
- [ ] Task 2: Revoke active sessions after successful email changes.
- [ ] Task 3: Improve email delivery failure handling.
- [ ] Task 4: Make email verification atomic and handle race conditions.
Phase 2 — Complete the remaining Redis implementation
After all four security tasks are completed, we'll continue with:
- [ ] Redis-backed rate limiting.
- [ ] Graceful Redis connection and disconnection.
- [ ] Redis cache invalidation improvements.
- [ ] Cache error handling and fallback.
- [ ] Session/cache integration where appropriate.
- [ ] Redis testing and verification.




## AWS

- npm install @aws-sdk/client-s3 @aws-sdk/s3-request-presigner multer

## Understand each package:
Package	                                          Purpose
@aws-sdk/client-s3	                Upload, retrieve and delete S3 objects
@aws-sdk/s3-request-presigner	      Generate temporary URLs for private images
multer	                            Receive image files from API requests


## Verify installation

- npm list @aws-sdk/client-s3 @aws-sdk/s3-request-presigner multer



## Image validation package
- npm install file-type


## AI INTEGRATION ##

# Technology stack

Technology	                               Purpose
Ollama	                              Local AI runtime
Qwen2.5 1.5B	                        Lightweight AI model
Qwen3 4B                              Advance AI model
Node.js	                              Backend integration
Express.js	                          Protected AI REST API
MongoDB	                              Account activity data
JWT	                                  Authentication


## What will our AI assistant do?
- Analyze account session activity.
- Explain potential account security risks.
- Provide personalized security suggestions.
- Suggest actions to protect the user's account.
- Generate easy-to-understand security reports.
The AI will provide suggestions only. It will not automatically modify accounts or receive passwords, tokens or password hashes.


## How it works

Authenticated user (Postman)

↓

Express REST API

↓

JWT authentication middleware

↓

MongoDB session activity

↓

Sanitized security information

↓

Ollama local AI model

↓

AI-generated security report



# COMMANDS

- RUNTIME: ollama --version 

- AI MODEL: ollama pull qwen2.5:1.5b

OR

- ollama pull qwen3:4b

# VERIFY

- ollama list

# TEST

- ollama run qwen2.5:1.5b

OR

- ollama run qwen3:4b

-> PROMPT

# EXIT

/bye






## Test Ollama REST API ##

- Ollama runs locally on port 11434, while AuthPro runs on port 5001.




1. Test Ollama connection

- curl http://localhost:11434/api/tags


2. Generate an AI response using REST API

- curl http://localhost:11434/api/generate \
  -H "Content-Type: application/json" \
  -d '{
    "model": "qwen2.5:1.5b", [OR "model": "qwen3:4b"]
    "prompt": "Give me 3 short account security tips.",
    "stream": false
  }'



  3. Expected response

  - {
  "model": "qwen2.5:1.5b", [OR "model": "qwen3:4b"]
  "response": "1. Use a strong password...",
  "done": true
}







## Create AI service in Node.js ##

1. Update .env

# Ollama AI Configuration
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=qwen2.5:1.5b [OR OLLAMA_MODEL=qwen3.4b]







2. Update environment validation

src/config/env.js

add these:

OLLAMA_BASE_URL: z.string().url().default(
  "http://127.0.0.1:11434"
),

OLLAMA_MODEL: z.string().min(1).default(
  "qwen2.5:1.5b" [OR "qwen3.4b"]
),


3. Create AI service




## Our AI assistant will analyze:
- Email verification status.
- Account status.
- Number of active sessions.
- Number of other active sessions.
- Account security recommendations.



## Final industry-relevant AI integration

- Schema-constrained AI generation.
- Professional system prompting.
- Context-aware security analysis.
- Zod runtime output validation.
- AI latency and token monitoring.
- Timeout and exception handling.
- Local inference and data privacy.



## Automated Postman assertions
Open Scripts → Post-response in Postman
----------------
pm.test("Status code is 200", function () {
    pm.response.to.have.status(200);
});

const result = pm.response.json();

pm.test("AI analysis completed successfully", function () {
    pm.expect(result.success).to.eql(true);
});

pm.test("Security report has valid structure", function () {
    const report = result.data.securityReport;

    pm.expect(report.executiveSummary).to.be.a("string");
    pm.expect(report.securityObservations).to.have.lengthOf(3);
    pm.expect(report.potentialExposures).to.have.lengthOf(2);
    pm.expect(report.recommendations).to.have.lengthOf(3);
    pm.expect(report.finalAssessment).to.be.a("string");
});

pm.test("Correct AI model is being used", function () {
    pm.expect(result.data.aiMetadata.model)
        .to.eql("qwen3:4b");
});

pm.test("AI response passed schema validation", function () {
    pm.expect(result.data.aiMetadata.schemaValidated)
        .to.eql(true);
});

pm.test("AI generation completed normally", function () {
    pm.expect(result.data.aiMetadata.completionReason)
        .to.eql("stop");
});

pm.test("AI token usage is recorded", function () {
    const metadata = result.data.aiMetadata;

    pm.expect(metadata.inputTokens).to.be.above(0);
    pm.expect(metadata.outputTokens).to.be.above(0);

    pm.expect(metadata.totalTokens).to.eql(
        metadata.inputTokens + metadata.outputTokens
    );
});

pm.test("AI latency is recorded", function () {
    pm.expect(result.data.aiMetadata.responseTimeMs)
        .to.be.above(0);
});

pm.test("Other sessions do not exceed total sessions", function () {
    const data = result.data.securityData;

    pm.expect(data.otherActiveSessions)
        .to.be.at.most(data.activeSessions);
});
---------------



## AI implementation achievements:

- Real LLM integration using Ollama
- Qwen3 4B local inference
- Context engineering with MongoDB
- Professional system prompting
- Schema-constrained JSON generation
- Zod runtime output validation
- AI latency monitoring
- Input and output token tracking
- Inference throughput monitoring
- JWT-protected AI endpoint
- Redis-based AI rate limiter
- Sensitive data minimization
- Successful end-to-end API execution




## Complete API inventory

TERMINAL:

for file in src/routes/*.js; do
  echo ""
  echo "================================"
  echo "FILE: $file"
  echo "================================"
  cat "$file"
done


## FINAL CODE INSPECTION

cat src/controllers/auth.controller.js


## I will use Node.js's built-in node:test module instead of Newman.


## OPTION 1
## Newman CLI integration
What is Newman?
Newman is a command-line tool that allows us to execute Postman collections directly from the terminal without opening the Postman application.


- npm install --save-dev newman
- npx newman --version

## create postman folder

- mkdir -p postman




## OPTION 2
mkdir -p tests/integration
touch tests/integration/smoke.test.js
touch .env.test


# PROTECT TEST CREDENTIALS

# Local test credentials
.env.test

# Test reports
test-reports/


## CONFIGURE .env.test

TEST_BASE_URL=http://localhost:5001/api/v1
TEST_EMAIL=your_verified_user_email
TEST_PASSWORD=your_user_password



# Create the automated test suite

tests/integration/smoke.test.js


# Add an npm test command

- npm pkg set 'scripts.test:smoke=node --env-file=.env.test --test tests/integration/smoke.test.js'


## RERUN SERVER AND THEN

- npm run test:smoke

