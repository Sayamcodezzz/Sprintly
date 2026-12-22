--
-- PostgreSQL database dump
--

\restrict TwQKBLXYEBVrFOgBvozeZ9cFfYsBgTe36Lrc5UwHLCQVeAAHAJ0qrLogsKzwism

-- Dumped from database version 18.6
-- Dumped by pg_dump version 18.6

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: ProjectRole; Type: TYPE; Schema: public; Owner: sprintly_user
--

CREATE TYPE public."ProjectRole" AS ENUM (
    'ADMIN',
    'MEMBER'
);


ALTER TYPE public."ProjectRole" OWNER TO sprintly_user;

--
-- Name: ProjectStatus; Type: TYPE; Schema: public; Owner: sprintly_user
--

CREATE TYPE public."ProjectStatus" AS ENUM (
    'ACTIVE',
    'INACTIVE',
    'COMPLETED'
);


ALTER TYPE public."ProjectStatus" OWNER TO sprintly_user;

--
-- Name: ProjectVisibility; Type: TYPE; Schema: public; Owner: sprintly_user
--

CREATE TYPE public."ProjectVisibility" AS ENUM (
    'PUBLIC',
    'PRIVATE'
);


ALTER TYPE public."ProjectVisibility" OWNER TO sprintly_user;

--
-- Name: RoomType; Type: TYPE; Schema: public; Owner: sprintly_user
--

CREATE TYPE public."RoomType" AS ENUM (
    'PUBLIC',
    'PRIVATE',
    'DIRECT',
    'GROUP_DIRECT'
);


ALTER TYPE public."RoomType" OWNER TO sprintly_user;

--
-- Name: TaskPriority; Type: TYPE; Schema: public; Owner: sprintly_user
--

CREATE TYPE public."TaskPriority" AS ENUM (
    'LOW',
    'MEDIUM',
    'HIGH'
);


ALTER TYPE public."TaskPriority" OWNER TO sprintly_user;

--
-- Name: TaskStatus; Type: TYPE; Schema: public; Owner: sprintly_user
--

CREATE TYPE public."TaskStatus" AS ENUM (
    'TODO',
    'IN_PROGRESS',
    'DONE',
    'HOLD'
);


ALTER TYPE public."TaskStatus" OWNER TO sprintly_user;

--
-- Name: WorkspaceRole; Type: TYPE; Schema: public; Owner: sprintly_user
--

CREATE TYPE public."WorkspaceRole" AS ENUM (
    'OWNER',
    'MEMBER'
);


ALTER TYPE public."WorkspaceRole" OWNER TO sprintly_user;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: EmailVerificationOTP; Type: TABLE; Schema: public; Owner: sprintly_user
--

CREATE TABLE public."EmailVerificationOTP" (
    id text NOT NULL,
    "userId" text NOT NULL,
    "otpHash" text NOT NULL,
    "expiresAt" timestamp(3) without time zone NOT NULL,
    attempts integer DEFAULT 0 NOT NULL,
    "verifiedAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public."EmailVerificationOTP" OWNER TO sprintly_user;

--
-- Name: GitHubInstallation; Type: TABLE; Schema: public; Owner: sprintly_user
--

CREATE TABLE public."GitHubInstallation" (
    id text NOT NULL,
    "userId" text NOT NULL,
    "installationId" text NOT NULL,
    "accountLogin" text NOT NULL,
    "accountType" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public."GitHubInstallation" OWNER TO sprintly_user;

--
-- Name: GitHubOAuthState; Type: TABLE; Schema: public; Owner: sprintly_user
--

CREATE TABLE public."GitHubOAuthState" (
    id text NOT NULL,
    state text NOT NULL,
    "userId" text NOT NULL,
    "expiresAt" timestamp(3) without time zone NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public."GitHubOAuthState" OWNER TO sprintly_user;

--
-- Name: Message; Type: TABLE; Schema: public; Owner: sprintly_user
--

CREATE TABLE public."Message" (
    id text NOT NULL,
    "roomId" text NOT NULL,
    "senderId" text NOT NULL,
    content text NOT NULL,
    "editedAt" timestamp(3) without time zone,
    "deletedAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public."Message" OWNER TO sprintly_user;

--
-- Name: Project; Type: TABLE; Schema: public; Owner: sprintly_user
--

CREATE TABLE public."Project" (
    id text NOT NULL,
    "workspaceId" text NOT NULL,
    "createdByMemberId" text NOT NULL,
    name text NOT NULL,
    description text,
    status public."ProjectStatus" DEFAULT 'ACTIVE'::public."ProjectStatus" NOT NULL,
    "startDate" timestamp(3) without time zone,
    "dueDate" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    visibility public."ProjectVisibility" DEFAULT 'PUBLIC'::public."ProjectVisibility" NOT NULL,
    "githubRepoUrl" text
);


ALTER TABLE public."Project" OWNER TO sprintly_user;

--
-- Name: ProjectMember; Type: TABLE; Schema: public; Owner: sprintly_user
--

CREATE TABLE public."ProjectMember" (
    id text NOT NULL,
    "projectId" text NOT NULL,
    "workspaceMemberId" text NOT NULL,
    role public."ProjectRole" DEFAULT 'MEMBER'::public."ProjectRole" NOT NULL,
    "joinedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public."ProjectMember" OWNER TO sprintly_user;

--
-- Name: RefreshToken; Type: TABLE; Schema: public; Owner: sprintly_user
--

CREATE TABLE public."RefreshToken" (
    id text NOT NULL,
    "tokenHash" text NOT NULL,
    "userId" text NOT NULL,
    "expiresAt" timestamp(3) without time zone NOT NULL,
    "revokedAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public."RefreshToken" OWNER TO sprintly_user;

--
-- Name: Room; Type: TABLE; Schema: public; Owner: sprintly_user
--

CREATE TABLE public."Room" (
    id text NOT NULL,
    "workspaceId" text NOT NULL,
    "createdByMemberId" text NOT NULL,
    name text,
    description text,
    type public."RoomType" DEFAULT 'PUBLIC'::public."RoomType" NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "userId" text
);


ALTER TABLE public."Room" OWNER TO sprintly_user;

--
-- Name: RoomMember; Type: TABLE; Schema: public; Owner: sprintly_user
--

CREATE TABLE public."RoomMember" (
    id text NOT NULL,
    "roomId" text NOT NULL,
    "workspaceMemberId" text NOT NULL,
    "joinedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "lastReadAt" timestamp(3) without time zone
);


ALTER TABLE public."RoomMember" OWNER TO sprintly_user;

--
-- Name: Session; Type: TABLE; Schema: public; Owner: sprintly_user
--

CREATE TABLE public."Session" (
    id text NOT NULL,
    "userId" text NOT NULL,
    "refreshTokenHash" text NOT NULL,
    device text,
    "ipAddress" text,
    "userAgent" text,
    "expiresAt" timestamp(3) without time zone NOT NULL,
    "lastActiveAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "revokedAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public."Session" OWNER TO sprintly_user;

--
-- Name: Task; Type: TABLE; Schema: public; Owner: sprintly_user
--

CREATE TABLE public."Task" (
    id text NOT NULL,
    "projectId" text NOT NULL,
    title text NOT NULL,
    description text,
    status public."TaskStatus" DEFAULT 'TODO'::public."TaskStatus" NOT NULL,
    priority public."TaskPriority" DEFAULT 'MEDIUM'::public."TaskPriority" NOT NULL,
    "createdByMemberId" text NOT NULL,
    "assignedToMemberId" text NOT NULL,
    "dueDate" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public."Task" OWNER TO sprintly_user;

--
-- Name: TaskAttachment; Type: TABLE; Schema: public; Owner: sprintly_user
--

CREATE TABLE public."TaskAttachment" (
    id text NOT NULL,
    "taskId" text NOT NULL,
    "fileName" text NOT NULL,
    "fileUrl" text NOT NULL,
    "fileType" text NOT NULL,
    "fileSize" integer,
    "uploadedByMemberId" text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public."TaskAttachment" OWNER TO sprintly_user;

--
-- Name: User; Type: TABLE; Schema: public; Owner: sprintly_user
--

CREATE TABLE public."User" (
    id text NOT NULL,
    name text NOT NULL,
    email text NOT NULL,
    password text NOT NULL,
    avatar text,
    phone text,
    bio text,
    dob timestamp(3) without time zone,
    "githubProfile" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "emailVerified" boolean DEFAULT false NOT NULL,
    "emailVerifiedAt" timestamp(3) without time zone
);


ALTER TABLE public."User" OWNER TO sprintly_user;

--
-- Name: Workspace; Type: TABLE; Schema: public; Owner: sprintly_user
--

CREATE TABLE public."Workspace" (
    id text NOT NULL,
    name text NOT NULL,
    slug text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public."Workspace" OWNER TO sprintly_user;

--
-- Name: WorkspaceInvite; Type: TABLE; Schema: public; Owner: sprintly_user
--

CREATE TABLE public."WorkspaceInvite" (
    id text NOT NULL,
    "workspaceId" text NOT NULL,
    "createdById" text NOT NULL,
    email text,
    "tokenHash" text NOT NULL,
    role public."WorkspaceRole" DEFAULT 'MEMBER'::public."WorkspaceRole" NOT NULL,
    "expiresAt" timestamp(3) without time zone NOT NULL,
    "acceptedAt" timestamp(3) without time zone,
    "revokedAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public."WorkspaceInvite" OWNER TO sprintly_user;

--
-- Name: WorkspaceMember; Type: TABLE; Schema: public; Owner: sprintly_user
--

CREATE TABLE public."WorkspaceMember" (
    id text NOT NULL,
    "userId" text NOT NULL,
    "workspaceId" text NOT NULL,
    role public."WorkspaceRole" DEFAULT 'MEMBER'::public."WorkspaceRole" NOT NULL,
    designation text,
    department text,
    "joinedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public."WorkspaceMember" OWNER TO sprintly_user;

--
-- Name: _prisma_migrations; Type: TABLE; Schema: public; Owner: sprintly_user
--

CREATE TABLE public._prisma_migrations (
    id character varying(36) NOT NULL,
    checksum character varying(64) NOT NULL,
    finished_at timestamp with time zone,
    migration_name character varying(255) NOT NULL,
    logs text,
    rolled_back_at timestamp with time zone,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    applied_steps_count integer DEFAULT 0 NOT NULL
);


ALTER TABLE public._prisma_migrations OWNER TO sprintly_user;

--
-- Data for Name: EmailVerificationOTP; Type: TABLE DATA; Schema: public; Owner: sprintly_user
--

COPY public."EmailVerificationOTP" (id, "userId", "otpHash", "expiresAt", attempts, "verifiedAt", "createdAt") FROM stdin;
e0c30f6e-e6d2-4ed3-a753-bb809a1a13ce	df429458-134d-43d7-be14-dd9729d7fd26	$2b$12$1GD1onW1IXIm7nM./pVj.uufUOqETkC6mYf43/OVGCDqHz4yMGMDW	2026-12-13 09:20:32.605	0	\N	2026-12-13 09:15:32.615
fa6fa444-3663-4ce1-b70f-7fee6e73e6c2	e26d482e-f374-4f05-a180-181448d96879	$2b$12$3pt1YJurBlNgposy5Iyuk.GXJPOiq4OCgh/eeWo94rCetGnHooWE.	2026-12-13 09:26:10.546	0	\N	2026-12-13 09:21:10.555
df27c468-ce27-458b-b5e7-ac788a14e506	4d73f7d7-3594-4e6c-9da9-d37a5e32039a	$2b$12$.PVTG9a2LzH4Lp2NSfeHguwBURdvnX7p81e9PoGNF/npdjkOw3pqG	2026-12-13 09:48:43.502	0	2026-12-13 09:44:24.046	2026-12-13 09:43:43.513
20e89677-48b3-4828-96dc-7cb25dff6e40	da702938-52aa-4916-a469-7bcb504b80c5	$2b$12$nqTZaHW1sdLABV.0/tqFC.4R6qG.oGY5o6wGTqToy8wSF8TYMah8.	2026-12-13 10:44:43.936	0	2026-12-13 10:40:52.265	2026-12-13 10:39:43.938
72bd212c-32a8-4cac-b51f-3da76f07ad72	3515907a-a810-46bd-a78c-6d63bd8e3c78	$2b$12$yB5rE70lxXvB8fXZO2fPTe89eo0l6hcAJHBY0dT1jt653NuGLRDc.	2026-12-20 12:41:42.99	1	2026-12-20 12:37:01.59	2026-12-20 12:36:43.005
\.


--
-- Data for Name: GitHubInstallation; Type: TABLE DATA; Schema: public; Owner: sprintly_user
--

COPY public."GitHubInstallation" (id, "userId", "installationId", "accountLogin", "accountType", "createdAt", "updatedAt") FROM stdin;
\.


--
-- Data for Name: GitHubOAuthState; Type: TABLE DATA; Schema: public; Owner: sprintly_user
--

COPY public."GitHubOAuthState" (id, state, "userId", "expiresAt", "createdAt") FROM stdin;
\.


--
-- Data for Name: Message; Type: TABLE DATA; Schema: public; Owner: sprintly_user
--

COPY public."Message" (id, "roomId", "senderId", content, "editedAt", "deletedAt", "createdAt") FROM stdin;
\.


--
-- Data for Name: Project; Type: TABLE DATA; Schema: public; Owner: sprintly_user
--

COPY public."Project" (id, "workspaceId", "createdByMemberId", name, description, status, "startDate", "dueDate", "createdAt", "updatedAt", visibility, "githubRepoUrl") FROM stdin;
\.


--
-- Data for Name: ProjectMember; Type: TABLE DATA; Schema: public; Owner: sprintly_user
--

COPY public."ProjectMember" (id, "projectId", "workspaceMemberId", role, "joinedAt") FROM stdin;
\.


--
-- Data for Name: RefreshToken; Type: TABLE DATA; Schema: public; Owner: sprintly_user
--

COPY public."RefreshToken" (id, "tokenHash", "userId", "expiresAt", "revokedAt", "createdAt") FROM stdin;
4f30c79d-bf7d-4e7d-87d2-3980fecc66b6	be2d6d1eb1064a0bffcbcafffc3ddae5a352174e4b72311206c999c0f271f2e4	40d526b4-de72-44f7-8f7c-975a7fd4211c	2026-12-21 12:38:25.676	\N	2026-12-14 12:38:25.692
b22755a2-037e-40ea-b098-b442907cba7a	2615cf7aa858365e5b8c0f9a2ef5358e6e1e5478f90e28849383105c54cd94a9	40d526b4-de72-44f7-8f7c-975a7fd4211c	2026-12-21 12:40:13.066	\N	2026-12-14 12:40:13.069
5a0b766a-8974-439d-b54b-cc963817165d	95bd3b50296b50462ff7ca6c88c53e3600da273637711e27fd5a6f785fa08291	40d526b4-de72-44f7-8f7c-975a7fd4211c	2026-12-21 18:40:36.242	\N	2026-12-14 18:40:36.253
7ea686bf-4c79-472b-823c-8e2b540edc3f	19befb62f6fe3b83f7c25f0f8d4143a42a3f35b13c6dc258e7f0a85d01af4d3b	3515907a-a810-46bd-a78c-6d63bd8e3c78	2026-12-27 12:37:02.055	\N	2026-12-20 12:37:02.06
29ddb52b-e6fa-4970-b403-f960ce48db1c	72a5b06a277b8426a17559822ba2ebfa927c3b0cab2c6d32931ca567a2d51982	3515907a-a810-46bd-a78c-6d63bd8e3c78	2026-12-27 12:47:11.662	\N	2026-12-20 12:47:11.664
267c9e14-3182-48f0-9344-d57b67275239	9d5d5696724e35d25cedeef37f522a57a4a6ed7522506fc99abd015eb912118a	3515907a-a810-46bd-a78c-6d63bd8e3c78	2026-12-27 13:10:25.853	\N	2026-12-20 13:10:25.856
98bc18a8-aa2d-462b-8faa-6df3f0e7a707	635c913d7ad8d8f9d0ba9bc8b7b26abe1ae2107e0952d1c1e20c1ee1ae8bbd66	40d526b4-de72-44f7-8f7c-975a7fd4211c	2026-12-28 13:13:08.689	\N	2026-12-21 13:13:08.701
8a50fad7-4908-48ef-8905-aa120ed57132	a312f8f080fc70756a2e48064c4e69817250f6e4529507e6378b248fee194f0f	40d526b4-de72-44f7-8f7c-975a7fd4211c	2026-12-28 13:17:07.002	\N	2026-12-21 13:17:07.006
99c074ba-cac9-40a7-8f2f-8b89c955626e	93b4231f3a52db0fc85a51bedfc516f00f280c5093e3ec97919fa87aa3367d96	40d526b4-de72-44f7-8f7c-975a7fd4211c	2026-12-28 15:02:30.63	\N	2026-12-21 15:02:30.634
1fd45bd1-1a35-4215-895e-b49c8bd4239f	76fe02623246eef75cba93df51980dd250a1e748b1d2a5cd79d5413d065de9f6	40d526b4-de72-44f7-8f7c-975a7fd4211c	2026-12-28 15:12:34.149	\N	2026-12-21 15:12:34.16
728ecc79-bf9f-40c5-b767-1e02c05c5314	7128e204820c1034a434ea77ea2626b40277c3170cade5464611e4733a97af7a	40d526b4-de72-44f7-8f7c-975a7fd4211c	2026-12-28 15:21:51.202	\N	2026-12-21 15:21:51.213
\.


--
-- Data for Name: Room; Type: TABLE DATA; Schema: public; Owner: sprintly_user
--

COPY public."Room" (id, "workspaceId", "createdByMemberId", name, description, type, "createdAt", "updatedAt", "userId") FROM stdin;
fd7b2264-b82f-446e-981c-30cef87b9469	b75247d6-3899-4fdb-840c-28e96f84a45f	37df6c6d-68ba-4711-9fc7-c586791f37e3	general	\N	PUBLIC	2026-12-20 12:37:22.064	2026-12-20 12:37:22.064	\N
\.


--
-- Data for Name: RoomMember; Type: TABLE DATA; Schema: public; Owner: sprintly_user
--

COPY public."RoomMember" (id, "roomId", "workspaceMemberId", "joinedAt", "lastReadAt") FROM stdin;
756cfa61-41a2-42bb-8742-6c14e71ee6d6	fd7b2264-b82f-446e-981c-30cef87b9469	37df6c6d-68ba-4711-9fc7-c586791f37e3	2026-12-20 12:37:22.067	\N
\.


--
-- Data for Name: Session; Type: TABLE DATA; Schema: public; Owner: sprintly_user
--

COPY public."Session" (id, "userId", "refreshTokenHash", device, "ipAddress", "userAgent", "expiresAt", "lastActiveAt", "revokedAt", "createdAt") FROM stdin;
5322e980-b466-4f2f-a834-396b44b7247f	40d526b4-de72-44f7-8f7c-975a7fd4211c	be2d6d1eb1064a0bffcbcafffc3ddae5a352174e4b72311206c999c0f271f2e4	Unknown browser on Unknown device	::1	curl/8.18.0	2026-12-21 12:38:25.676	2026-12-14 12:38:25.685	\N	2026-12-14 12:38:25.685
0777a379-4f4b-4a53-9cb1-f94e0231ee00	40d526b4-de72-44f7-8f7c-975a7fd4211c	2615cf7aa858365e5b8c0f9a2ef5358e6e1e5478f90e28849383105c54cd94a9	Unknown browser on Unknown device	::1	curl/8.18.0	2026-12-21 12:40:13.066	2026-12-14 12:40:13.067	\N	2026-12-14 12:40:13.067
746cd994-cb88-4727-aa5a-f70ee25894b9	40d526b4-de72-44f7-8f7c-975a7fd4211c	95bd3b50296b50462ff7ca6c88c53e3600da273637711e27fd5a6f785fa08291	Unknown browser on Unknown device	::1	curl/8.18.0	2026-12-21 18:40:36.242	2026-12-14 18:40:36.25	\N	2026-12-14 18:40:36.25
9bcccc14-9c64-4f68-88df-7ea2ee064e84	3515907a-a810-46bd-a78c-6d63bd8e3c78	19befb62f6fe3b83f7c25f0f8d4143a42a3f35b13c6dc258e7f0a85d01af4d3b	Chrome on Linux	::1	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36	2026-12-27 12:37:02.055	2026-12-20 12:37:02.057	\N	2026-12-20 12:37:02.057
b0a78ba7-2da4-4de4-8ced-8bdbe38110ce	3515907a-a810-46bd-a78c-6d63bd8e3c78	72a5b06a277b8426a17559822ba2ebfa927c3b0cab2c6d32931ca567a2d51982	Chrome on Linux	::1	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36	2026-12-27 12:47:11.662	2026-12-20 12:47:11.662	\N	2026-12-20 12:47:11.662
cd696c71-e284-4f17-9b7a-4f530ad827ff	3515907a-a810-46bd-a78c-6d63bd8e3c78	9d5d5696724e35d25cedeef37f522a57a4a6ed7522506fc99abd015eb912118a	Chrome on Linux	::1	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36	2026-12-27 13:10:25.853	2026-12-20 13:10:25.854	\N	2026-12-20 13:10:25.854
51d880f1-452d-46fb-aaee-023bbf18c171	40d526b4-de72-44f7-8f7c-975a7fd4211c	635c913d7ad8d8f9d0ba9bc8b7b26abe1ae2107e0952d1c1e20c1ee1ae8bbd66	Unknown browser on Unknown device	::1	curl/8.18.0	2026-12-28 13:13:08.689	2026-12-21 13:13:08.697	\N	2026-12-21 13:13:08.697
629a0565-fec3-4178-9033-d7cfdde277b9	40d526b4-de72-44f7-8f7c-975a7fd4211c	a312f8f080fc70756a2e48064c4e69817250f6e4529507e6378b248fee194f0f	Unknown browser on Unknown device	::1	curl/8.18.0	2026-12-28 13:17:07.002	2026-12-21 13:17:07.004	\N	2026-12-21 13:17:07.004
5436aa42-ee0a-4d92-b161-83edcb21dcfb	40d526b4-de72-44f7-8f7c-975a7fd4211c	93b4231f3a52db0fc85a51bedfc516f00f280c5093e3ec97919fa87aa3367d96	Unknown browser on Unknown device	::1	curl/8.18.0	2026-12-28 15:02:30.63	2026-12-21 15:02:30.632	\N	2026-12-21 15:02:30.632
294ac341-139b-4c9d-b1e0-8cc67225732c	40d526b4-de72-44f7-8f7c-975a7fd4211c	76fe02623246eef75cba93df51980dd250a1e748b1d2a5cd79d5413d065de9f6	Unknown browser on Unknown device	::1	curl/8.18.0	2026-12-28 15:12:34.149	2026-12-21 15:12:34.157	\N	2026-12-21 15:12:34.157
752a9b4e-17ea-4680-9d4d-6b6f049d60a9	40d526b4-de72-44f7-8f7c-975a7fd4211c	7128e204820c1034a434ea77ea2626b40277c3170cade5464611e4733a97af7a	Unknown browser on Unknown device	::1	curl/8.18.0	2026-12-28 15:21:51.202	2026-12-21 15:21:51.21	\N	2026-12-21 15:21:51.21
\.


--
-- Data for Name: Task; Type: TABLE DATA; Schema: public; Owner: sprintly_user
--

COPY public."Task" (id, "projectId", title, description, status, priority, "createdByMemberId", "assignedToMemberId", "dueDate", "createdAt", "updatedAt") FROM stdin;
\.


--
-- Data for Name: TaskAttachment; Type: TABLE DATA; Schema: public; Owner: sprintly_user
--

COPY public."TaskAttachment" (id, "taskId", "fileName", "fileUrl", "fileType", "fileSize", "uploadedByMemberId", "createdAt") FROM stdin;
\.


--
-- Data for Name: User; Type: TABLE DATA; Schema: public; Owner: sprintly_user
--

COPY public."User" (id, name, email, password, avatar, phone, bio, dob, "githubProfile", "createdAt", "updatedAt", "emailVerified", "emailVerifiedAt") FROM stdin;
4801c051-f1c7-4736-9408-aa4229aaddcf	satya1	satya1@gmail.com	$2b$12$ic1s/mMEa3VbMYXLXYqgquNP9HfOQX2ECbyZmJ.qb3ACiRt2lFPO2	\N	\N	\N	\N	\N	2026-12-12 21:00:05.228	2026-12-12 21:00:05.228	f	\N
bdbbf71a-ae26-4aef-ba7c-9aefbdb12d1d	Sayam	sayamkhajuria1@gmail.com	$2b$12$WT6B9hzhsMW8nUIXENiyCuhriUlxiEa8OatFXI//7lxJOSi.5B6DO	\N	\N	\N	\N	\N	2026-12-12 21:01:19.521	2026-12-12 21:01:19.521	f	\N
8e4bc14f-3280-4c14-8770-773a59048ec2	Sayam	sayamkhajuria2@gmail.com	$2b$12$siiRuwLHcOmlGcqB1A84lOij3yCykmFnlbiIQO2OC136DcGzagLpG	\N	\N	\N	\N	\N	2026-12-12 21:02:47.479	2026-12-12 21:02:47.479	f	\N
80687afc-f814-494f-95e4-105d2ca8e2cc	sayam12	sayamsayam5621@gmail.com	$2b$12$RhXWoiIee.0Vx1sab2UGge3COGZL1wiytv5rvKBOgciq65hdFLNW.	\N	\N	\N	\N	\N	2026-12-12 21:06:24.401	2026-12-12 21:06:24.401	f	\N
df429458-134d-43d7-be14-dd9729d7fd26	sayam12	sayamsayam5@gmail.com	$2b$12$c1YpMFE8WFAHt7VMHzFm5.Sj2Sl8zKriOd6Ma28DsLnNuPU15BBGG	\N	\N	\N	\N	\N	2026-12-13 09:15:32.388	2026-12-13 09:15:32.388	f	\N
7159353c-067e-40a5-83a3-2837cc113263	sayam12	sayamsayam1@gmail.com	$2b$12$nlx46lbbAiQ23wYuSTaEzOrzHFvct1U8VGBurfigVLiZmnmoc/1LS	\N	\N	\N	\N	\N	2026-12-13 09:17:49.843	2026-12-13 09:17:49.843	f	\N
e26d482e-f374-4f05-a180-181448d96879	sayam12	sayamsayam12@gmail.com	$2b$12$/Hf.StWCYKZmrtmh6LKM2unqdISqcsM1VhNZ6gAGGnZA.DsuGkgKe	\N	\N	\N	\N	\N	2026-12-13 09:21:10.328	2026-12-13 09:21:10.328	f	\N
4d73f7d7-3594-4e6c-9da9-d37a5e32039a	sayam12	madankhajuria4@gmail.com	$2b$12$5Pm6pkVbSKP2esPigmdpMu1EZNOkH33r9jEEoc3LyXrqnzzjtRimi	\N	\N	\N	\N	\N	2026-12-13 09:43:43.284	2026-12-13 09:44:24.264	t	2026-12-13 09:44:24.046
21aec6c2-b6a8-47dd-854b-a0a1606efcf7	satya	satya@gmail.com	$2b$12$mGsBbOwWEQXa8Q15JOlNN.fS3DAgsikdMgEbQrlybx838jsqdSUAC	\N	\N	\N	\N	\N	2026-12-12 08:55:50.006	2026-12-12 08:55:50.006	t	\N
da702938-52aa-4916-a469-7bcb504b80c5	sayam12	sayamsrk@gmail.com	$2b$12$lRaBLAn2elQ5CymXW035b.lDf/n/X3azj3Jei2qxdhnXWgKZQfAP.	\N	\N	\N	\N	\N	2026-12-13 10:11:39.411	2026-12-13 10:40:52.482	t	2026-12-13 10:40:52.265
40d526b4-de72-44f7-8f7c-975a7fd4211c	sayamkhajuria	sayamkhajuria@gmail.com	$2b$12$z00ap8Ctzj1K2DinOn1EVO.FkMCE5K1/BEtFta9ODvZHS3Lww4nNW	\N	\N	\N	\N	\N	2026-12-12 07:58:05.681	2026-12-12 07:58:05.681	t	\N
3515907a-a810-46bd-a78c-6d63bd8e3c78	sayam	sayamsayam562@gmail.com	$2b$12$8OVOnauRvACecFrMrx45B.ygGwLw4YFZvkWaJ9IeOJbWvo3ROz.W2	\N	\N	\N	\N	\N	2026-12-12 21:03:46.59	2026-12-20 12:37:02.048	t	2026-12-20 12:37:01.59
\.


--
-- Data for Name: Workspace; Type: TABLE DATA; Schema: public; Owner: sprintly_user
--

COPY public."Workspace" (id, name, slug, "createdAt", "updatedAt") FROM stdin;
0878b860-5a85-48f9-bb61-d9f3c5411499	Arinova Studio	arinova-studio-094298da	2026-12-14 12:41:36.589	2026-12-14 12:41:36.589
b75247d6-3899-4fdb-840c-28e96f84a45f	ArinovaStudio	arinovastudio-b5877808	2026-12-20 12:37:22.052	2026-12-20 12:37:22.052
\.


--
-- Data for Name: WorkspaceInvite; Type: TABLE DATA; Schema: public; Owner: sprintly_user
--

COPY public."WorkspaceInvite" (id, "workspaceId", "createdById", email, "tokenHash", role, "expiresAt", "acceptedAt", "revokedAt", "createdAt") FROM stdin;
\.


--
-- Data for Name: WorkspaceMember; Type: TABLE DATA; Schema: public; Owner: sprintly_user
--

COPY public."WorkspaceMember" (id, "userId", "workspaceId", role, designation, department, "joinedAt") FROM stdin;
76cabeba-80d8-425e-b60b-a0d105b0b6a6	40d526b4-de72-44f7-8f7c-975a7fd4211c	0878b860-5a85-48f9-bb61-d9f3c5411499	OWNER	\N	\N	2026-12-14 12:41:36.589
37df6c6d-68ba-4711-9fc7-c586791f37e3	3515907a-a810-46bd-a78c-6d63bd8e3c78	b75247d6-3899-4fdb-840c-28e96f84a45f	OWNER	\N	\N	2026-12-20 12:37:22.058
\.


--
-- Data for Name: _prisma_migrations; Type: TABLE DATA; Schema: public; Owner: sprintly_user
--

COPY public._prisma_migrations (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count) FROM stdin;
3196a542-c68c-40ae-92c2-35f37dc86a4b	6429526ecbffb1995d809b46e794976294b13b6cd92c6c1922f50ad958fcbe0d	2026-12-11 15:29:39.091324+05:30	20261211095938_init	\N	\N	2026-12-11 15:29:38.992457+05:30	1
542f5b49-2f37-4434-872a-dc881162f696	a0e820ddd5b763119addffc25d9473d3512f10f18e91af6b2f751dd93a3da8ab	2026-12-12 13:36:16.76752+05:30	20261212080616_add_email_verification	\N	\N	2026-12-12 13:36:16.74385+05:30	1
40d545ae-dc19-4cfc-8b10-c0a7d8a2fe14	857b344a74bb6205837920f7d4faa6db0e41814d8a70652de1d7fae8b88c72b3	2026-12-13 01:00:06.43732+05:30	20261212193006_rename_email_verification_otp	\N	\N	2026-12-13 01:00:06.410829+05:30	1
2375ecd3-5e5b-4949-859c-97529b66c7b2	6469c34dbd9b3b1a62fdc1e8dfcf939a97cd4be7692ca2922ee59142713daad0	2026-12-14 00:17:05.702964+05:30	20261213184705_add_refresh_tokens	\N	\N	2026-12-14 00:17:05.68454+05:30	1
3cc92615-2d90-4f87-989e-41c4b9bdd350	473b4180fb3f1494c8006d2ec132841c5d67ffe3ac55ff4cfbe58d0040003ffb	2026-12-14 23:42:11.782524+05:30	20261214143040_add_projects_and_tasks	\N	\N	2026-12-14 23:42:11.696858+05:30	1
755c9dc6-e63f-4b60-85e1-8f04417c2808	a6693cfb9cec96bfd89055fa0ad58714ae3b3bb0c8e8a78051fafb5bf1ddc00e	2026-12-15 23:34:25.838323+05:30	20261215180425_add_project_visibility	\N	\N	2026-12-15 23:34:25.830512+05:30	1
c2883465-519d-49dc-8438-bcf68ca8d13a	01017cf40b80453023047f471e81d181dcbccbded8246f24f934a70162a36b02	2026-12-21 10:58:00.856013+05:30	20261221052800_add_github_installation	\N	\N	2026-12-21 10:58:00.806+05:30	1
e4b9c9be-c262-4987-bec2-55123c45ff09	be1e3dd633b52dbbda7c67aafe5bc8ed961654355b41c608e4cadc935b828c3e	2026-12-21 20:54:35.857959+05:30	20261221152435_add_github_oauth_state	\N	\N	2026-12-21 20:54:35.845076+05:30	1
\.


--
-- Name: EmailVerificationOTP EmailVerificationOTP_pkey; Type: CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."EmailVerificationOTP"
    ADD CONSTRAINT "EmailVerificationOTP_pkey" PRIMARY KEY (id);


--
-- Name: GitHubInstallation GitHubInstallation_pkey; Type: CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."GitHubInstallation"
    ADD CONSTRAINT "GitHubInstallation_pkey" PRIMARY KEY (id);


--
-- Name: GitHubOAuthState GitHubOAuthState_pkey; Type: CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."GitHubOAuthState"
    ADD CONSTRAINT "GitHubOAuthState_pkey" PRIMARY KEY (id);


--
-- Name: Message Message_pkey; Type: CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."Message"
    ADD CONSTRAINT "Message_pkey" PRIMARY KEY (id);


--
-- Name: ProjectMember ProjectMember_pkey; Type: CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."ProjectMember"
    ADD CONSTRAINT "ProjectMember_pkey" PRIMARY KEY (id);


--
-- Name: Project Project_pkey; Type: CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."Project"
    ADD CONSTRAINT "Project_pkey" PRIMARY KEY (id);


--
-- Name: RefreshToken RefreshToken_pkey; Type: CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."RefreshToken"
    ADD CONSTRAINT "RefreshToken_pkey" PRIMARY KEY (id);


--
-- Name: RoomMember RoomMember_pkey; Type: CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."RoomMember"
    ADD CONSTRAINT "RoomMember_pkey" PRIMARY KEY (id);


--
-- Name: Room Room_pkey; Type: CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."Room"
    ADD CONSTRAINT "Room_pkey" PRIMARY KEY (id);


--
-- Name: Session Session_pkey; Type: CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."Session"
    ADD CONSTRAINT "Session_pkey" PRIMARY KEY (id);


--
-- Name: TaskAttachment TaskAttachment_pkey; Type: CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."TaskAttachment"
    ADD CONSTRAINT "TaskAttachment_pkey" PRIMARY KEY (id);


--
-- Name: Task Task_pkey; Type: CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."Task"
    ADD CONSTRAINT "Task_pkey" PRIMARY KEY (id);


--
-- Name: User User_pkey; Type: CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."User"
    ADD CONSTRAINT "User_pkey" PRIMARY KEY (id);


--
-- Name: WorkspaceInvite WorkspaceInvite_pkey; Type: CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."WorkspaceInvite"
    ADD CONSTRAINT "WorkspaceInvite_pkey" PRIMARY KEY (id);


--
-- Name: WorkspaceMember WorkspaceMember_pkey; Type: CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."WorkspaceMember"
    ADD CONSTRAINT "WorkspaceMember_pkey" PRIMARY KEY (id);


--
-- Name: Workspace Workspace_pkey; Type: CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."Workspace"
    ADD CONSTRAINT "Workspace_pkey" PRIMARY KEY (id);


--
-- Name: _prisma_migrations _prisma_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public._prisma_migrations
    ADD CONSTRAINT _prisma_migrations_pkey PRIMARY KEY (id);


--
-- Name: EmailVerificationOTP_expiresAt_idx; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE INDEX "EmailVerificationOTP_expiresAt_idx" ON public."EmailVerificationOTP" USING btree ("expiresAt");


--
-- Name: EmailVerificationOTP_userId_idx; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE INDEX "EmailVerificationOTP_userId_idx" ON public."EmailVerificationOTP" USING btree ("userId");


--
-- Name: GitHubInstallation_installationId_key; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE UNIQUE INDEX "GitHubInstallation_installationId_key" ON public."GitHubInstallation" USING btree ("installationId");


--
-- Name: GitHubInstallation_userId_idx; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE INDEX "GitHubInstallation_userId_idx" ON public."GitHubInstallation" USING btree ("userId");


--
-- Name: GitHubInstallation_userId_key; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE UNIQUE INDEX "GitHubInstallation_userId_key" ON public."GitHubInstallation" USING btree ("userId");


--
-- Name: GitHubOAuthState_expiresAt_idx; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE INDEX "GitHubOAuthState_expiresAt_idx" ON public."GitHubOAuthState" USING btree ("expiresAt");


--
-- Name: GitHubOAuthState_state_key; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE UNIQUE INDEX "GitHubOAuthState_state_key" ON public."GitHubOAuthState" USING btree (state);


--
-- Name: GitHubOAuthState_userId_idx; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE INDEX "GitHubOAuthState_userId_idx" ON public."GitHubOAuthState" USING btree ("userId");


--
-- Name: Message_roomId_createdAt_idx; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE INDEX "Message_roomId_createdAt_idx" ON public."Message" USING btree ("roomId", "createdAt");


--
-- Name: Message_senderId_idx; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE INDEX "Message_senderId_idx" ON public."Message" USING btree ("senderId");


--
-- Name: ProjectMember_projectId_workspaceMemberId_key; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE UNIQUE INDEX "ProjectMember_projectId_workspaceMemberId_key" ON public."ProjectMember" USING btree ("projectId", "workspaceMemberId");


--
-- Name: ProjectMember_workspaceMemberId_idx; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE INDEX "ProjectMember_workspaceMemberId_idx" ON public."ProjectMember" USING btree ("workspaceMemberId");


--
-- Name: Project_createdByMemberId_idx; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE INDEX "Project_createdByMemberId_idx" ON public."Project" USING btree ("createdByMemberId");


--
-- Name: Project_workspaceId_name_key; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE UNIQUE INDEX "Project_workspaceId_name_key" ON public."Project" USING btree ("workspaceId", name);


--
-- Name: Project_workspaceId_status_idx; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE INDEX "Project_workspaceId_status_idx" ON public."Project" USING btree ("workspaceId", status);


--
-- Name: RefreshToken_expiresAt_idx; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE INDEX "RefreshToken_expiresAt_idx" ON public."RefreshToken" USING btree ("expiresAt");


--
-- Name: RefreshToken_tokenHash_key; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE UNIQUE INDEX "RefreshToken_tokenHash_key" ON public."RefreshToken" USING btree ("tokenHash");


--
-- Name: RefreshToken_userId_idx; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE INDEX "RefreshToken_userId_idx" ON public."RefreshToken" USING btree ("userId");


--
-- Name: RoomMember_roomId_workspaceMemberId_key; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE UNIQUE INDEX "RoomMember_roomId_workspaceMemberId_key" ON public."RoomMember" USING btree ("roomId", "workspaceMemberId");


--
-- Name: RoomMember_workspaceMemberId_idx; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE INDEX "RoomMember_workspaceMemberId_idx" ON public."RoomMember" USING btree ("workspaceMemberId");


--
-- Name: Room_workspaceId_type_idx; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE INDEX "Room_workspaceId_type_idx" ON public."Room" USING btree ("workspaceId", type);


--
-- Name: Session_expiresAt_idx; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE INDEX "Session_expiresAt_idx" ON public."Session" USING btree ("expiresAt");


--
-- Name: Session_refreshTokenHash_key; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE UNIQUE INDEX "Session_refreshTokenHash_key" ON public."Session" USING btree ("refreshTokenHash");


--
-- Name: Session_userId_idx; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE INDEX "Session_userId_idx" ON public."Session" USING btree ("userId");


--
-- Name: TaskAttachment_taskId_idx; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE INDEX "TaskAttachment_taskId_idx" ON public."TaskAttachment" USING btree ("taskId");


--
-- Name: TaskAttachment_uploadedByMemberId_idx; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE INDEX "TaskAttachment_uploadedByMemberId_idx" ON public."TaskAttachment" USING btree ("uploadedByMemberId");


--
-- Name: Task_assignedToMemberId_idx; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE INDEX "Task_assignedToMemberId_idx" ON public."Task" USING btree ("assignedToMemberId");


--
-- Name: Task_createdByMemberId_idx; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE INDEX "Task_createdByMemberId_idx" ON public."Task" USING btree ("createdByMemberId");


--
-- Name: Task_projectId_status_idx; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE INDEX "Task_projectId_status_idx" ON public."Task" USING btree ("projectId", status);


--
-- Name: User_email_key; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE UNIQUE INDEX "User_email_key" ON public."User" USING btree (email);


--
-- Name: WorkspaceInvite_expiresAt_idx; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE INDEX "WorkspaceInvite_expiresAt_idx" ON public."WorkspaceInvite" USING btree ("expiresAt");


--
-- Name: WorkspaceInvite_tokenHash_key; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE UNIQUE INDEX "WorkspaceInvite_tokenHash_key" ON public."WorkspaceInvite" USING btree ("tokenHash");


--
-- Name: WorkspaceInvite_workspaceId_idx; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE INDEX "WorkspaceInvite_workspaceId_idx" ON public."WorkspaceInvite" USING btree ("workspaceId");


--
-- Name: WorkspaceMember_userId_idx; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE INDEX "WorkspaceMember_userId_idx" ON public."WorkspaceMember" USING btree ("userId");


--
-- Name: WorkspaceMember_userId_workspaceId_key; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE UNIQUE INDEX "WorkspaceMember_userId_workspaceId_key" ON public."WorkspaceMember" USING btree ("userId", "workspaceId");


--
-- Name: WorkspaceMember_workspaceId_role_idx; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE INDEX "WorkspaceMember_workspaceId_role_idx" ON public."WorkspaceMember" USING btree ("workspaceId", role);


--
-- Name: Workspace_slug_key; Type: INDEX; Schema: public; Owner: sprintly_user
--

CREATE UNIQUE INDEX "Workspace_slug_key" ON public."Workspace" USING btree (slug);


--
-- Name: EmailVerificationOTP EmailVerificationOTP_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."EmailVerificationOTP"
    ADD CONSTRAINT "EmailVerificationOTP_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: GitHubInstallation GitHubInstallation_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."GitHubInstallation"
    ADD CONSTRAINT "GitHubInstallation_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Message Message_roomId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."Message"
    ADD CONSTRAINT "Message_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES public."Room"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Message Message_senderId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."Message"
    ADD CONSTRAINT "Message_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES public."WorkspaceMember"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: ProjectMember ProjectMember_projectId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."ProjectMember"
    ADD CONSTRAINT "ProjectMember_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES public."Project"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: ProjectMember ProjectMember_workspaceMemberId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."ProjectMember"
    ADD CONSTRAINT "ProjectMember_workspaceMemberId_fkey" FOREIGN KEY ("workspaceMemberId") REFERENCES public."WorkspaceMember"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Project Project_createdByMemberId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."Project"
    ADD CONSTRAINT "Project_createdByMemberId_fkey" FOREIGN KEY ("createdByMemberId") REFERENCES public."WorkspaceMember"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Project Project_workspaceId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."Project"
    ADD CONSTRAINT "Project_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES public."Workspace"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: RefreshToken RefreshToken_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."RefreshToken"
    ADD CONSTRAINT "RefreshToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: RoomMember RoomMember_roomId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."RoomMember"
    ADD CONSTRAINT "RoomMember_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES public."Room"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: RoomMember RoomMember_workspaceMemberId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."RoomMember"
    ADD CONSTRAINT "RoomMember_workspaceMemberId_fkey" FOREIGN KEY ("workspaceMemberId") REFERENCES public."WorkspaceMember"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Room Room_createdByMemberId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."Room"
    ADD CONSTRAINT "Room_createdByMemberId_fkey" FOREIGN KEY ("createdByMemberId") REFERENCES public."WorkspaceMember"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Room Room_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."Room"
    ADD CONSTRAINT "Room_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: Room Room_workspaceId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."Room"
    ADD CONSTRAINT "Room_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES public."Workspace"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Session Session_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."Session"
    ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: TaskAttachment TaskAttachment_taskId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."TaskAttachment"
    ADD CONSTRAINT "TaskAttachment_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES public."Task"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: TaskAttachment TaskAttachment_uploadedByMemberId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."TaskAttachment"
    ADD CONSTRAINT "TaskAttachment_uploadedByMemberId_fkey" FOREIGN KEY ("uploadedByMemberId") REFERENCES public."WorkspaceMember"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Task Task_assignedToMemberId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."Task"
    ADD CONSTRAINT "Task_assignedToMemberId_fkey" FOREIGN KEY ("assignedToMemberId") REFERENCES public."WorkspaceMember"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Task Task_createdByMemberId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."Task"
    ADD CONSTRAINT "Task_createdByMemberId_fkey" FOREIGN KEY ("createdByMemberId") REFERENCES public."WorkspaceMember"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Task Task_projectId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."Task"
    ADD CONSTRAINT "Task_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES public."Project"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: WorkspaceInvite WorkspaceInvite_createdById_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."WorkspaceInvite"
    ADD CONSTRAINT "WorkspaceInvite_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: WorkspaceInvite WorkspaceInvite_workspaceId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."WorkspaceInvite"
    ADD CONSTRAINT "WorkspaceInvite_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES public."Workspace"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: WorkspaceMember WorkspaceMember_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."WorkspaceMember"
    ADD CONSTRAINT "WorkspaceMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: WorkspaceMember WorkspaceMember_workspaceId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: sprintly_user
--

ALTER TABLE ONLY public."WorkspaceMember"
    ADD CONSTRAINT "WorkspaceMember_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES public."Workspace"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict TwQKBLXYEBVrFOgBvozeZ9cFfYsBgTe36Lrc5UwHLCQVeAAHAJ0qrLogsKzwism

