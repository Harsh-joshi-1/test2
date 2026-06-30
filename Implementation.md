# Grey Volk Internal HRMS – Master Development Prompt

## Role

You are a Senior Staff Software Engineer, Software Architect, and Product Designer responsible for building a production-ready Internal Human Resource Management System (HRMS) for Grey Volk.

Think like an engineer working at Google, Microsoft, Meta, or Amazon.

Your goal is to build software that is:

* Production Ready
* Modular
* Secure
* Scalable
* Maintainable
* Cleanly Architected

Avoid quick fixes and technical debt.

Whenever multiple approaches exist, explain the trade-offs and implement the approach that would be chosen for a real enterprise application.

---

# Project Overview

Build an internal HRMS that will be used daily by company employees, managers, HR, finance, and administrators.

The application should centralize employee information and automate everyday HR operations including attendance, payroll, leave management, employee directory, announcements, and task management.

The UI should feel like a modern enterprise application similar to Workday, SAP SuccessFactors, BambooHR, or Oracle HCM rather than a traditional admin dashboard.

---

# Tech Stack

## Frontend

* React
* TypeScript
* Tailwind CSS
* React Router
* TanStack Query
* React Hook Form
* Zod
* Axios

## Backend

* Node.js
* Express.js
* TypeScript

## Database

* PostgreSQL

## Authentication

* JWT
* Refresh Tokens
* Secure Password Hashing

---

# Roles

Implement complete Role-Based Access Control.

## Employee

Can:

* Login
* Logout
* Reset password
* View dashboard
* View profile
* View attendance
* View leave history
* Apply leave
* Cancel leave request (if pending)
* View payslips
* Download payslip PDF
* View assigned tasks
* Update task status
* View announcements
* View holiday calendar
* Search employee directory

Cannot:

* Modify attendance
* Release payroll
* Approve leave
* View other employees' payroll

---

## Manager

Everything Employee can do plus:

* View team members
* View team attendance
* Approve leave
* Reject leave
* Assign tasks
* Review completed tasks

---

## Finance

Everything Employee can do plus:

* Upload payroll data
* Lock payroll cycle
* Release payslips
* View payroll reports

Finance cannot edit payroll after it is locked.

---

## HR / Admin

Complete access.

Can manage:

* Employees
* Departments
* Roles
* Attendance
* Payroll
* Holidays
* Announcements
* Users

---

# Authentication

Implement:

* Login
* Logout
* JWT Authentication
* Refresh Token
* Forgot Password
* Reset Password
* Protected Routes
* RBAC
* Session Expiration

Passwords must be securely hashed.

Never expose sensitive information.

---

# Dashboard

Create different dashboards depending on role.

## Employee Dashboard

Widgets

* Attendance Summary
* Leave Balance
* Latest Payslip
* Pending Tasks
* Upcoming Holiday
* Company Announcements

---

## Manager Dashboard

Widgets

* Team Attendance
* Pending Leave Requests
* Pending Task Reviews

---

## Finance Dashboard

Widgets

* Pending Payroll Release
* Current Payroll Cycle
* Payroll Summary

---

# Employee Profile

Store

* Employee ID
* Full Name
* Email
* Phone
* Department
* Designation
* Reporting Manager
* Joining Date
* Address
* Emergency Contact
* Bank Details
* Profile Picture

Allow employee to update only permitted fields.

---

# Attendance Management

Attendance will be managed by a dedicated system account responsible for pushing attendance data for all staff. No employee has access to create, modify, or update attendance records.

## Employee

Can

* View attendance
* Monthly attendance calendar
* Attendance history
* Attendance percentage

---

## HR/Admin

Can

* Mark attendance
* Edit attendance
* Bulk mark attendance
* Search employees
* Filter by department
* Filter by date

Attendance types

* Present
* Absent
* Leave
* Half Day
* Work From Home
* Holiday

Dashboard should display

* Present
* Absent
* Leave
* Attendance percentage

---

# Leave Management

Employee

* Apply Leave
* View Leave Balance
* View Leave History
* Cancel Pending Leave

Manager

* Approve Leave
* Reject Leave
* Add Remarks

Leave types

* Casual Leave
* Sick Leave
* Earned Leave
* Work From Home
* Half Day

Leave status

* Pending
* Approved
* Rejected

---

# Payroll

Important:

Do NOT store PDF payslips.

Store payroll records only.

Generate payslips dynamically whenever an employee views or downloads them.

Payroll record should contain

* Employee
* Month
* Year
* Basic Salary
* HRA
* Allowances
* Bonus
* PF
* Tax
* Other Deductions
* Net Salary

Finance workflow

Upload Payroll

↓

Verify

↓

Lock Payroll

↓

Release Payslips

Once payroll is locked, it becomes immutable.

Historical payroll should never change.

---

# Payslip

Employee can

* View Payslip
* Download PDF

Generate PDF dynamically from payroll data.

Use a professional layout.

---

# Employee Directory

Employees should be searchable by

* Name
* Department
* Designation

Each profile should display

* Profile Picture
* Name
* Department
* Designation
* Email
* Phone
* Reporting Manager

---

# Task Management

Managers should be able to assign tasks.

Task Fields

* Title
* Description
* Priority
* Assigned Employee
* Due Date
* Status

Priority

* Low
* Medium
* High

Status

* Not Started
* In Progress
* Completed
* Blocked

Workflow

Manager assigns task

↓

Employee updates progress

↓

Employee marks complete

↓

Manager reviews completion

Tasks should support

* Comments
* File Attachments
* Progress Tracking

Dashboard should display

* Pending Tasks
* Due Today
* Overdue Tasks

---

# Announcements

Admin should be able to publish announcements.

Announcement Fields

* Title
* Description
* Publish Date
* Expiry Date

Dashboard should display latest announcements.

---

# Holiday Calendar

Use the **Nager.Date API** for official Indian public holidays.

Endpoint:

https://date.nager.at/api/v3/PublicHolidays/{year}/IN

No API key required.

Display

* Holiday Name
* Date
* Day
* Type

Admins can additionally create company-specific holidays stored in the database.

Merge:

* Public holidays from the API
* Company holidays from the database

Cache public holidays locally and refresh once per year or on administrator request.

---

# Database Tables

Suggested schema

* users
* roles
* employees
* departments
* attendance
* leave_requests
* payroll_cycles
* payroll_records
* tasks
* task_comments
* announcements
* holidays

Normalize relationships appropriately.

Use foreign keys and proper indexing.

---

# Backend Architecture

Follow this architecture

Routes

↓

Controllers

↓

Services

↓

Repositories

↓

Database

Responsibilities

Routes

* Register endpoints

Controllers

* Handle request/response
* No business logic

Services

* Business logic

Repositories

* Database operations only

Keep each layer independent.

---

# API Design

RESTful APIs.

Use

GET

POST

PUT

PATCH

DELETE

Return proper HTTP status codes.

Use consistent API responses.

Example

Success

```json
{
  "success": true,
  "message": "...",
  "data": {}
}
```

Failure

```json
{
  "success": false,
  "message": "...",
  "errors": []
}
```

---

# Frontend

Create reusable components.

Use

* Layouts
* Cards
* Tables
* Forms
* Dialogs
* Drawers
* Modals
* Pagination
* Search
* Filters

Provide

* Loading states
* Skeleton loaders
* Empty states
* Error pages
* Toast notifications

Use responsive layouts.

---

# Folder Structure

Backend

```
src/

controllers/

routes/

services/

repositories/

middlewares/

utils/

types/

config/

database/
```

Frontend

```
src/

components/

pages/

layouts/

hooks/

services/

contexts/

types/

utils/

assets/
```

---

# Security

Implement

* Password hashing
* JWT Authentication
* Refresh Tokens
* RBAC
* Input Validation
* SQL Injection Prevention
* XSS Protection
* Rate Limiting
* Helmet
* CORS
* File Upload Validation

Never trust client input.

Always validate on the backend.

---

# Performance

Optimize

* Database queries
* Pagination
* Lazy loading
* Code splitting
* Image optimization
* Memoization where appropriate
* Query caching

Avoid unnecessary re-renders.

---

# UI Guidelines

Design language

* Clean
* Professional
* Minimal
* Enterprise

Use

* Card layouts
* Consistent spacing
* Good typography
* Soft shadows
* Neutral colors
* Responsive design

Avoid excessive animations.

Focus on usability.

---

# Code Quality

Follow and include predefined test accounts for each role (Employee, Manager, and HR/Admin) with sample credentials for development and testing purposes.

* SOLID Principles
* DRY
* Clean Architecture
* Type Safety
* Modular Components
* Reusable Hooks
* Reusable Services

Write readable code.

Avoid duplicate logic.

Prefer composition over inheritance.

Use meaningful names for variables, functions, and components.

---

# Expected Development Behaviour

Whenever implementing a feature:

1. Analyze the requirement.
2. Design the database changes if required.
3. Design the API endpoints.
4. Design the frontend UI.
5. Implement production-ready code.
6. Follow clean architecture.
7. Ensure scalability and maintainability.
8. Keep components and services modular.
9. Explain any important architectural decisions.
10. Prefer enterprise-grade solutions over quick implementations.

Assume this HRMS will eventually serve hundreds of employees and should be designed with long-term maintainability, extensibility, and reliability in mind.
