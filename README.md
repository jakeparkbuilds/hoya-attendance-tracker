# Georgetown Attendance Tracker

A simple web app for professors to track student attendance.

## App Overview
- Create a class/section
- Add students (name + email)
- Take attendance for a selected date
- View past attendance records on a separate screen

## Key Design Decisions / Assumptions
- Single-user app (no login/auth)
- Attendance is stored by class and date
- Past Records is a separate screen for clarity

## How Data is Stored
- In-memory only (JavaScript state)
- Refreshing the page clears all data

## Extra Features Implemented
- Prevent duplicate student emails within a class
- Filter attendance history by date
- Georgetown-themed UI + background logo watermark
