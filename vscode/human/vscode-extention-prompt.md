# Initial

From applications in pro-plti-apps-plti-cloud, build a VS Code mega extension "Productivity Apps"

This extention user stories:

1. As a user, I want to edit and open *.jroadmap (JSON format) files in VS Code with roadmap-plti-cloud tool (open each file in a separate dedicated editor)

2. As a user, I want to edit and open *.jweek (JSON format) files in VS Code with week-plti-cloud tool (open each file in a separate dedicated editor)

Technical notes:
- Do not touch anything in human/ folder
- Document how to test and use and publish this extention
- Make sure everything can be published with MIT license
- Make possibility to add more applications inside this extention, so each new tool will have entry in apps-plti-cloud and in VS code extention
- All outputs for publishing put in dist/ folder
- Tools must not have a custom header and inport / export JSON buttons as it will works with VS Code system to identify which file to open and save
- Make necessary adjustments to source applications to make them compatible with web and VS Code scenarios
- Put code related for extention and its build in vscode/ folder
- Ensure user can create empty files

# Iteration 1

Improve following feedback:

- As for week put roadmap configuration (year) in VS Code menu
- For week show week number in title, for roadmap year in title
- Ensure user can create empty files
- Ensure extention is self-contained and do not use any external dependencies and do not contain any external links
- Create "Productivity Apps" extention agent skill which can help to agents generate json files .jroadmap and .jweek
