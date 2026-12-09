# My To-Do List

A simple to-do list website. Everyone signs up with their own account and gets their own list, and a ✨ button uses ChatGPT to suggest things to do today.

Built with plain HTML, [Supabase](https://supabase.com) (accounts and database) and the OpenAI API.

## Files

| File | What it does |
|---|---|
| `index.html` | The website itself |
| `supabase/setup.sql` | Creates the to-do table so people can only see their own list |
| `supabase/functions/suggest/index.ts` | Runs the ChatGPT suggestions on Supabase's servers, so the OpenAI key stays secret |

## Setup

1. **Supabase:** Create a project. In **SQL Editor**, run `supabase/setup.sql`. Then copy your **Project URL** and **publishable key** (find them under **Connect** or **Project Settings → API Keys**).
2. **ChatGPT button:** Under **Edge Functions → Secrets**, add `OPENAI_API_KEY`. Create a new function named `suggest` (choose **Via Editor**), paste in `supabase/functions/suggest/index.ts`, and deploy it. Then turn **Verify JWT** off; the code checks logins itself.
3. **Website:** In `index.html`, replace the two `PASTE_YOUR...` values with your Project URL and publishable key.
4. **Go live:** Drag a folder that holds `index.html` onto [app.netlify.com/drop](https://app.netlify.com/drop). Then, in Supabase, go to **Authentication → URL Configuration** and set **Site URL** to your new link.

## Security note

Never put your OpenAI key in `index.html` or in any file in this repo. It belongs only in Supabase's **Edge Functions → Secrets**. The Supabase URL and publishable key are safe to put in the page.
