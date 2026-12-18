# Roadmap

## Initial prompt

Build an offline-first tool to plan a roadmap for one calendar year.

### 1. Year and months

As a user, I want to see one year divided into months.

- Group the months into quarters (Q1–Q4).
- Use seasonal colors and icons for the month columns.
- Give each month a column where I can place roadmap items.
- Keep all months on one page and let me scroll horizontally within the matrix.
- Let me specify the year.
- Let me hide months I no longer need to see, such as completed months.

### 2. Streams

As a user, I want separate streams for areas such as Personal and Business.

- Let me reorder streams.
- Give each stream a color, title, notes, icon and list of annual goals that I can break down into monthly goals and activities.
- Show each stream as a row in the horizontally scrollable matrix, with months as columns.

### 3. Annual goals

As a user, I want to add annual goals to each stream.

### 4. Monthly goals

As a user, I want to add roadmap items that represent my goals for each month.

- Give each monthly goal a title and notes.
- Let me move goals between months.
- Show the stream's color and icon in the stream selector when I add or edit a goal.
- Show my annual goals for inspiration while I add or edit monthly goals.
- Let me optionally link a monthly goal to an annual goal.
  - If I move the monthly goal to another stream, remove its links to the original stream's annual goals.

### 5. Annual goals view

As a user, I want a separate view of the year that shows only annual goals.

### 6. Goal status

As a user, I want to change each goal's status from **Planned** to **Done**.

### 7. Year notes

As a user, I want to add notes for the year. Keep the roadmap and the year notes editor on the same page so I can manage everything in one place.

### 8. Rich text editing

As a user who takes notes frequently, I want a WYSIWYG editor for year, stream and goal notes.

- Support standard text formatting and lists.
- Let me add links and automatically recognize URLs as I type.
- Support checklists so I can mark subtasks as complete.

### 9. Year report

As a user, I want a report that includes all notes and counts of completed and planned goals.

### 10. Technical requirements

- Consider the same approach as an offline-first weekly planner. Build a single self-contained HTML file that stores state locally and can save and load local files.
- Document the file format and update the documentation whenever the format changes.
- Save all state, including time blocks, notes, statuses, descriptions, colors and their labels.
- Keep the interface simple and require as few fields as possible for quick planning.
- Prepare the project for a public repository with an MIT license, a basic README and a user guide.
- If the app includes sample data, let me reset all data and start with a blank page.
- Place the distribution in `dist/`.

## Iteration 2

### Streams and goals

- Give stream rows different background colors so I can focus on one at a time.
- Let me hide streams.
- Use the roadmap matrix style for the annual goals view.
- When I click **Year goals**, show annual goals beside the stream so I can compare them with monthly goals.
- Give annual and monthly goals numbers or customizable references that I can remember and use in my paper notebook.
- Let me edit stream titles and the year inline.

### Milestones and deadlines

- Let me add milestones and deadlines with a date, title, description and icon.
- Show the icon and title on the roadmap.

The project is still in development. Backward compatibility is optional.

## Iteration 3

- Use just two columns in the annual goals view, **Streams** and **Goals**. Keep all goals in the same column.
- Place the year notes editor beside the roadmap.
- Open a stream's annual goals in a second fixed column. Use a left-right arrow icon for the control that opens it.
- Let me use a single emoji from the system emoji picker as a stream icon.

The project is still in development. Backward compatibility is optional.

## Iteration 4

- Support **Tab** to indent items in bulleted lists, checklists and numbered lists so I can create outlines.
- When I select lines and choose a list format, apply it to those lines. The editor currently inserts a list after the selection.
- Let me add informational items, such as comments, alongside goals and key dates in each matrix cell.
- Align the heights of the roadmap and the year notes editor.

The project is still in development. Backward compatibility is optional.

## Iteration 5

- Let me move informational items and key dates between streams.
- Let me optionally link key dates and informational items to annual goals.
- Sort items by reference within each group. Display the groups in each matrix cell in this order.

  1. Informational items
  2. Key dates
  3. Goals

- Let me choose an emoji for key dates and informational items, just as I can for streams.

## Iteration 6

Print the roadmap matrix with streams and their annual goals on landscape A4 pages. Give each quarter (Q1–Q4) its own page.

## Iteration 7

Let me choose colors for informational items so I can flag warnings and critical issues.
