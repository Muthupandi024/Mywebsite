import logging
from typing import List, Tuple

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import hash_password
from app.models.portfolio import (
    Achievement,
    AdminUser,
    Certificate,
    ContactInfo,
    Education,
    Experience,
    Profile,
    Project,
    Skill,
    WebsiteSetting,
)

logger = logging.getLogger(__name__)


def seed_admin_user(db: Session) -> None:
    settings = get_settings()
    existing = db.query(AdminUser).first()
    if existing:
        return

    if not settings.ADMIN_PASSWORD:
        logger.warning(
            "ADMIN_PASSWORD is not set in environment; skipping initial admin creation. "
            "Set ADMIN_EMAIL, ADMIN_USERNAME, and ADMIN_PASSWORD in backend/.env and run run_seed.py."
        )
        return

    admin = AdminUser(
        email=settings.ADMIN_EMAIL.strip().lower(),
        username=settings.ADMIN_USERNAME.strip(),
        password_hash=hash_password(settings.ADMIN_PASSWORD),
        role="owner",
        is_active=True,
    )
    db.add(admin)
    db.commit()
    logger.info("Initial portfolio owner account created for %s.", admin.email)


def seed_portfolio_content(db: Session) -> None:
    # 1. Profile
    if db.query(Profile).count() == 0:
        db.add(
            Profile(
                full_name="Muthupandi C",
                professional_title="Aspiring Software Developer | Full-Stack Web Development | Python & Java",
                animated_roles=[
                    "Full-Stack Web Developer",
                    "Python & FastAPI Engineer",
                    "Java & DSA Problem Solver",
                    "AI & Cybersecurity Builder",
                ],
                short_intro=(
                    "B.Tech Information Technology student building scalable full-stack applications, "
                    "intelligent AI platforms, and security-first web systems."
                ),
                summary=(
                    "B.Tech Information Technology student skilled in Python, Java, React.js, Flask, FastAPI, "
                    "MySQL, and RESTful API development, with hands-on experience in full-stack, AI, and "
                    "cybersecurity projects. Strong foundation in DSA, OOP, and DBMS, seeking a Software "
                    "Developer role to build scalable, secure, and reliable software solutions."
                ),
                location="Sivakasi, Tamil Nadu, India",
                career_interests=[
                    "Full-Stack Software Engineering",
                    "Backend API Architecture (FastAPI & Flask)",
                    "Applied AI & Machine Learning Systems",
                    "Cybersecurity & Digital Twin Platforms",
                ],
                profile_image_url=None,
                github_url="https://github.com/MuthupandiC",
                linkedin_url="https://www.linkedin.com/in/muthupandi-c",
                degree="B.Tech Information Technology",
                college="AAA College of Engineering and Technology, Sivakasi",
                education_duration="June 2023 - June 2027",
                cgpa="9.17",
                open_to_work=True,
            )
        )

    # 2. Skills (no invented percentages; show_proficiency defaults to False)
    if db.query(Skill).count() == 0:
        skill_groups: List[Tuple[str, List[Tuple[str, str]]]] = [
            (
                "Programming Languages",
                [
                    ("Python", "Terminal"),
                    ("Java", "Coffee"),
                    ("SQL", "Database"),
                    ("JavaScript", "Braces"),
                    ("HTML5", "FileCode"),
                    ("CSS3", "Palette"),
                ],
            ),
            (
                "Frameworks and Libraries",
                [
                    ("React.js", "Atom"),
                    ("Flask", "Flame"),
                    ("FastAPI", "Zap"),
                    ("NumPy", "Grid"),
                    ("Pandas", "Table"),
                    ("scikit-learn", "BrainCircuit"),
                ],
            ),
            (
                "Core Concepts",
                [
                    ("DSA", "GitBranch"),
                    ("OOP", "Boxes"),
                    ("RESTful API Development", "Webhook"),
                    ("DBMS", "HardDrive"),
                    ("JWT Authentication", "KeyRound"),
                    ("RBAC", "ShieldCheck"),
                    ("Cybersecurity Fundamentals", "Lock"),
                    ("AI & Machine Learning Fundamentals", "Cpu"),
                    ("UI/UX Design", "Layout"),
                    ("IoT Fundamentals", "Radio"),
                ],
            ),
            (
                "Tools and Platforms",
                [
                    ("Git", "GitCommit"),
                    ("GitHub", "Github"),
                    ("MySQL", "Database"),
                    ("SQLite", "Server"),
                    ("Power BI", "BarChart3"),
                    ("Excel", "FileSpreadsheet"),
                    ("Figma", "Figma"),
                    ("Postman", "Send"),
                    ("VS Code", "Code2"),
                    ("PyCharm", "Laptop"),
                    ("IntelliJ IDEA", "Code"),
                    ("Jupyter Notebook", "BookOpen"),
                    ("Google Colab", "Cloud"),
                ],
            ),
            (
                "Soft Skills",
                [
                    ("Problem Solving", "Puzzle"),
                    ("Analytical Thinking", "SearchCheck"),
                    ("Team Collaboration", "Users"),
                    ("Communication", "MessageSquare"),
                    ("Adaptability", "RefreshCw"),
                    ("Time Management", "Clock"),
                ],
            ),
        ]
        order = 1
        for category, items in skill_groups:
            for name, icon_name in items:
                db.add(
                    Skill(
                        name=name,
                        category=category,
                        icon_name=icon_name,
                        proficiency=None,
                        show_proficiency=False,
                        display_order=order,
                        is_published=True,
                    )
                )
                order += 1

    # 3. Projects
    if db.query(Project).count() == 0:
        projects_seed = [
            Project(
                title="Hospital Management System",
                slug="hospital-management-system",
                short_description=(
                    "Full-stack healthcare operations portal to manage patients, doctors, appointments, "
                    "and billing records with responsive UI and RESTful backend APIs."
                ),
                full_description=(
                    "A comprehensive full-stack Hospital Management System engineered with React.js, Flask, and MySQL. "
                    "Designed to streamline clinical workflows across patient registration, doctor scheduling, "
                    "appointment tracking, and automated billing record generation.\n\n"
                    "Key Highlights:\n"
                    "- Modular RESTful API architecture with clean validation and relational MySQL schema.\n"
                    "- Responsive React.js interface for receptionists, doctors, and administrators.\n"
                    "- Structured billing ledger, appointment status lifecycle, and search filtering."
                ),
                technologies=["React.js", "Flask", "MySQL", "RESTful APIs", "Python"],
                category="Full-Stack Web",
                is_featured=True,
                is_published=True,
                display_order=1,
            ),
            Project(
                title="AI-Driven Cyber Digital Twin Platform",
                slug="ai-driven-cyber-digital-twin-platform",
                short_description=(
                    "Security-focused digital twin platform featuring JWT authentication, email OTP verification, "
                    "RBAC, threat monitoring, AI risk prediction, and executive reporting."
                ),
                full_description=(
                    "An AI-Driven Cyber Digital Twin Platform built with React.js, FastAPI, MySQL, JWT, Python, and SMTP. "
                    "Models infrastructure assets as real-time digital twins to monitor threats, predict vulnerability risk, "
                    "and enforce strict access control.\n\n"
                    "Key Highlights:\n"
                    "- Secure JWT authentication paired with SMTP email OTP verification and Role-Based Access Control (RBAC).\n"
                    "- Automated threat telemetry ingestion, risk scoring, and predictive anomaly insights.\n"
                    "- Interactive reporting dashboards for security posture assessment."
                ),
                technologies=["React.js", "FastAPI", "MySQL", "JWT", "Python", "SMTP", "RBAC"],
                category="Cybersecurity & AI",
                is_featured=True,
                is_published=True,
                display_order=2,
            ),
            Project(
                title="AI Career Navigator System",
                slug="ai-career-navigator-system",
                short_description=(
                    "Machine learning-powered career recommendation system delivering personalized role guidance "
                    "from skills, interests, and academic performance."
                ),
                full_description=(
                    "An intelligent career guidance web application built with React.js, Flask, SQLite, and a "
                    "Random Forest classifier in scikit-learn. Evaluates student skill profiles, technical interests, "
                    "and academic indicators to suggest tailored career tracks and skill roadmaps.\n\n"
                    "Key Highlights:\n"
                    "- Trained Random Forest model served via Flask REST endpoints.\n"
                    "- Persistent assessment history stored in SQLite.\n"
                    "- Clean, student-friendly React UI presenting matched roles and growth recommendations."
                ),
                technologies=["React.js", "Flask", "SQLite", "Random Forest", "scikit-learn", "Python"],
                category="AI & Machine Learning",
                is_featured=True,
                is_published=True,
                display_order=3,
            ),
            Project(
                title="AI Disaster Relief Digital Twin Platform",
                slug="ai-disaster-relief-digital-twin-platform",
                short_description=(
                    "IoT + 3D Digital Twin platform integrating Arduino UNO, NodeMCU sensors, Three.js visualization, "
                    "emergency alerts, and AI-based disaster risk prediction."
                ),
                full_description=(
                    "An end-to-end AI Disaster Relief Digital Twin Platform uniting hardware IoT telemetry with "
                    "3D web visualization and predictive analytics.\n\n"
                    "Key Highlights:\n"
                    "- Live environmental telemetry captured via Arduino UNO, NodeMCU, and IoT sensors.\n"
                    "- Interactive Three.js 3D digital twin scene reflecting real-time hazard status.\n"
                    "- Flask + MySQL backend triggering automated emergency alerts and AI risk predictions."
                ),
                technologies=[
                    "React.js",
                    "Flask",
                    "MySQL",
                    "Three.js",
                    "Arduino UNO",
                    "NodeMCU",
                    "IoT Sensors",
                ],
                category="IoT & Digital Twin",
                is_featured=True,
                is_published=True,
                display_order=4,
            ),
        ]
        db.add_all(projects_seed)

    # 4. Experience / Internships
    if db.query(Experience).count() == 0:
        db.add_all(
            [
                Experience(
                    role_title="Web Design Intern",
                    organization="EI Systems / Robokwik (AICTE)",
                    location="Remote",
                    start_date="October 2025",
                    end_date="November 2025",
                    is_current=False,
                    description=(
                        "Completed an intensive AICTE-affiliated Web Design internship focused on crafting responsive, "
                        "accessible, and user-centric web interfaces with modern layout architecture and interactive UI patterns."
                    ),
                    skills_learned=[
                        "Responsive Web Design",
                        "UI/UX Prototyping",
                        "Component Layout Systems",
                        "Cross-Browser Compatibility",
                    ],
                    technologies=["HTML5", "CSS3", "JavaScript", "Figma", "UI/UX Design"],
                    display_order=1,
                    is_published=True,
                ),
                Experience(
                    role_title="AI & ML Intern",
                    organization="Edunet Foundation (AICTE | Shell India)",
                    location="Remote",
                    start_date="July 2025",
                    end_date="August 2025",
                    is_current=False,
                    description=(
                        "Participated in the AICTE & Shell India Skills4Future AI & Machine Learning internship, "
                        "building data preprocessing pipelines, supervised learning models, and evaluative notebooks."
                    ),
                    skills_learned=[
                        "Data Preprocessing & Feature Engineering",
                        "Supervised Machine Learning",
                        "Model Evaluation & Tuning",
                        "Applied Python Data Analysis",
                    ],
                    technologies=["Python", "NumPy", "Pandas", "scikit-learn", "Jupyter Notebook"],
                    display_order=2,
                    is_published=True,
                ),
            ]
        )

    # 5. Education
    if db.query(Education).count() == 0:
        db.add_all(
            [
                Education(
                    degree="B.Tech Information Technology",
                    field_of_study="Information Technology",
                    institution="AAA College of Engineering and Technology",
                    location="Sivakasi, Tamil Nadu, India",
                    start_date="June 2023",
                    end_date="June 2027",
                    score_label="CGPA",
                    score_value="9.17",
                    description=(
                        "Focused on Data Structures & Algorithms, Object-Oriented Programming, Database Management Systems, "
                        "Full-Stack Web Engineering, Artificial Intelligence, and Cybersecurity."
                    ),
                    display_order=1,
                    is_published=True,
                ),
                Education(
                    degree="Higher Secondary Certificate (HSC)",
                    field_of_study="Computer Science & Mathematics",
                    institution="Kalaimagal Hr. Sec. School",
                    location="Thiruthangal, Sivakasi, Tamil Nadu, India",
                    start_date="June 2022",
                    end_date="May 2023",
                    score_label="Percentage",
                    score_value="83%",
                    description="Completed higher secondary education with strong foundations in mathematics and computing.",
                    display_order=2,
                    is_published=True,
                ),
            ]
        )

    # 6. Certificates
    if db.query(Certificate).count() == 0:
        db.add_all(
            [
                Certificate(
                    title="Oracle Cloud Infrastructure 2025 Certified AI Foundations Associate",
                    issuer="Oracle",
                    issue_date="2025",
                    description="Foundational certification covering AI, Machine Learning, Deep Learning, and OCI AI services.",
                    display_order=1,
                    is_published=True,
                ),
                Certificate(
                    title="Web Development Fundamentals",
                    issuer="IBM SkillsBuild",
                    issue_date="2025",
                    description="Core web engineering principles covering semantic HTML, modern CSS, JavaScript, and responsive web design.",
                    display_order=2,
                    is_published=True,
                ),
                Certificate(
                    title="Python Programming",
                    issuer="GUVI (HCL, Google for Education)",
                    issue_date="2024",
                    description="Comprehensive Python programming certification covering core syntax, data structures, and problem solving.",
                    display_order=3,
                    is_published=True,
                ),
                Certificate(
                    title="HTML, Python & Flask",
                    issuer="Udemy",
                    issue_date="2024",
                    description="Hands-on web application development using HTML5 templates, Python backend logic, and Flask routing.",
                    display_order=4,
                    is_published=True,
                ),
                Certificate(
                    title="Artificial Intelligence Fundamentals",
                    issuer="Great Learning",
                    issue_date="2024",
                    description="Introduction to AI concepts, search strategies, machine learning workflows, and real-world applications.",
                    display_order=5,
                    is_published=True,
                ),
            ]
        )

    # 7. Achievements
    if db.query(Achievement).count() == 0:
        db.add(
            Achievement(
                title="1st Place – LINKED Event at Vortex '26",
                event_name="LINKED (Vortex '26 National Level Technical Symposium)",
                organizer="NIT Tiruchirappalli",
                date_str="2026",
                prize_or_rank="1st Place • ₹2,500 Cash Prize",
                description=(
                    "Secured 1st Place in the LINKED event at Vortex '26, a National Level Technical Symposium "
                    "organized by NIT Tiruchirappalli. Awarded a ₹2,500 cash prize."
                ),
                display_order=1,
                is_published=True,
            )
        )

    # 8. Contact Info
    if db.query(ContactInfo).count() == 0:
        db.add(
            ContactInfo(
                email="cmuthupandi302@gmail.com",
                phone="+91 8015899931",
                location="Sivakasi, Tamil Nadu, India",
                linkedin_url="https://www.linkedin.com/in/muthupandi-c",
                github_url="https://github.com/MuthupandiC",
                availability_text="Open to Software Developer Internships & Full-Time Roles",
            )
        )

    # 9. Website Settings
    if db.query(WebsiteSetting).count() == 0:
        db.add(
            WebsiteSetting(
                site_title="Muthupandi C | Software Developer Portfolio",
                seo_title="Muthupandi C – Full-Stack Developer & B.Tech IT Portfolio",
                seo_description=(
                    "Portfolio of Muthupandi C, B.Tech IT student and aspiring Software Developer skilled in "
                    "Python, Java, React.js, Flask, FastAPI, MySQL, AI, and Cybersecurity."
                ),
                seo_keywords=(
                    "Muthupandi C, Software Developer, Full-Stack Developer, Python, Java, React.js, FastAPI, "
                    "Flask, MySQL, Sivakasi, AAA College of Engineering and Technology"
                ),
                theme_mode="dark",
                accent_color="electric",
                show_particles=True,
                show_custom_cursor=True,
                email_notifications_enabled=False,
                smtp_port=587,
            )
        )

    db.commit()


def run_all_seeds(db: Session) -> None:
    seed_admin_user(db)
    seed_portfolio_content(db)
