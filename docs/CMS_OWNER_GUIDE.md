# Keeping the site up to date

Everything visitors read is changed at `/admin`. Sign in with your password and
the code of your authenticator app. **Overview** has a button for each usual
job, and the menu below **On the site** opens every list.

## The first time after the new design

**Overview** offers **Use the short texts**. One click gives every page the short
texts that came with the design and puts the chapters of the story into the CMS.
Dates, links, pictures and files stay. Sections that are no longer needed are
archived, and the long texts remain in the history of each entry. **Keep my
texts** leaves everything as it is. The offer then disappears.

## What works the same everywhere

- **Save** puts the change on the site a few seconds later. If a text is too
  long or something is missing, the form says so and nothing changes.
- The **arrows** change the order. The site uses the same order.
- **Hide** takes an entry off the site and keeps it. **Show** brings it back.
- The bin deletes an entry for good. A project is archived first, and only an
  archived project can be deleted.
- **See it on the site** opens the page that shows the list.
- Fields under **Not shown in the present design** are kept, but visitors do
  not see them.

## The story on the home page

The first time, open **Home story** and choose **Copy the story to edit it**.
From then on every chapter is yours.

- **Add a chapter** asks for a world, a name on the route, a title and a text.
  The link is optional. The counters show what fits on a phone.
- **The open sky** suits a chapter without a place.
- The arrows change the order of the flight. The Earth is always last.
- With the last chapter deleted, the site tells the story of the design again.

**Home intro** has the sentence below your name, the button that starts the
flight and the two links at its end. Your job title is in **Personal info**.

## A new project

1. **Project Hub**, then **Add a project**. Fill in the title, summary, type and
   topics, choose a world, and save. It is a draft that only you can see.
2. **Edit** opens its workspace. Write the page under **Case Study**: one
   section for each part, with facts below it when there are figures.
3. **Links** and **Media** are optional.
4. **Publishing** lists what is still missing. When the list is empty, choose
   **Online, everybody sees it** and save.

**Overview** in the workspace changes the title, texts, topics and world later.
A new address keeps the old links working.

## Jobs, studies, certificates, skills and CVs

Open the list, then **Add** or **Edit**. Dates are a month and a year, as on
LinkedIn. **Present** stands for a job you still have.

- **Work experience:** in the role, what comes after the line `|` is shown
  smaller. Write one task per line under **What you did**.
- **Skills:** choose a group, or type the name of a new one.
- **CV files:** **Edit**, then **Upload new** for the PDF and the Word file.
  When the file is already stored, use **Choose existing**.

## Pages

**Page Builder** has the title, menu name, search texts and 3D world of every
page (**Edit page settings**) and the blocks it consists of. A block of the kind
*Work experience* or *Education list* shows its list, so new entries appear by
themselves.

- Addresses of pages cannot be changed, so links never break.
- **Social preview image** can stay empty: the site has 3D pictures of its own.
- **Duplicate** copies a block with everything in it. If the connection fails,
  choose it again: no second copy is made.

## Pictures and files

**Media Library** holds everything that was uploaded. Pictures may be JPG, PNG
or WebP, and CVs PDF or DOCX. Say what a picture shows, for people who cannot see
it.

## Going back

Below every form, **Revision history** lists the earlier versions. Open one and
choose **Go back to the version before**.

## How a change reaches visitors

- Each list is read from Firestore once and kept in the site's cache. Saving
  refreshes only the lists you changed.
- If Firestore does not answer, for example when the free daily limit is
  reached, visitors keep seeing the last good version of every page.
- A deployment made while Firestore is unavailable starts from
  `data/content-snapshot.ts` and changes to the CMS content by itself.
- The free plan allows 50,000 reads a day and starts again at midnight Pacific
  time. Visits do not count towards it, only work in the back office.
