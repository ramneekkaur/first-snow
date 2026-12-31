# First Snow

A one-minute animated film that runs in the browser, for the New Year. First you watch someone walk. Then you walk the same way yourself, and leave a light on for someone else.

Someone walks through a dark, snowy forest with a lantern. The wind almost puts it out, but they keep going. They rest while twelve small lights rise into the night, one for each month. They light an old lantern on a post for whoever comes next, then reach a mountain valley where other lanterns are moving in the dark, just before sunrise. There are no videos, photos, 3D models or sound recordings in this project. Every tree, snowflake, mountain and note is made in code.

**Watch it:** [first-snow-film.vercel.app](https://first-snow-film.vercel.app/)

| | |
|---|---|
| ![Forest](docs/forest.jpg) | ![The walk](docs/walk.jpg) |
| ![Twelve lights](docs/twelve.jpg) | ![Passing the light on](docs/pass.jpg) |
| ![The valley](docs/valley.jpg) | ![Sunrise](docs/sunrise.jpg) |

## The walk after the film

After the film you visit the same places yourself. Five small lanterns at the bottom of the screen show the way, and each one lights up when you have done something there. You can follow them in order or tap any of them. **Main page** at the top left brings you back to the beginning from everywhere, and nothing you made gets lost.

| | |
|---|---|
| ![The snowflake puzzle](docs/snowflake.jpg) | ![A solved snowflake](docs/solved.jpg) |
| ![Lanterns and fireworks over the valley](docs/lanterns.jpg) | ![The lantern post after a link was copied](docs/send.jpg) |

1. **Film.** Watch it first. Nothing interrupts it.
2. **Snowflake.** In the clearing where the walker rests, cut the snowflake of the day or one that a friend made.
3. **Valley.** On the hill, light lanterns and send up fireworks.
4. **Send.** At the old lantern post, make the film for someone. The dark lamp lights up when you copy or share your link.
5. **Sunrise.** Everything you did comes back: your snowflake falls, your lanterns shine, and the last words tell what you did tonight. Then you can write a letter to yourself.

What you have done stays in your own browser, unless you join your friends. The snowflake goes dark again every day, because there is a new one.

## The snowflake puzzle

You see a finished paper snowflake and a folded piece of paper. Choose a pair of scissors, decide where to cut, then unfold it and see.

- **One a day.** It comes from the date, so everyone gets the same one. Monday is the easiest and Sunday the hardest. A missed day can't be played later. Five short lessons come first, one thing to do at a time, and the thing to tap glows. You can skip them, and **How to cut** opens them again at any time while your snowflake waits.
- **Your score is the number of unfolds.** Fewer is better, and the first result of a day counts. If you leave in the middle, your cuts and your score wait for you.
- **Fold once more.** Cuts made before the extra fold appear 6 times, and most cuts made after it appear 12 times. That is where the thinking starts. You can open that fold again and keep cutting, as often as you like.
- **Cut one for a friend.** Your snowflake travels in the link, and your friend has to work out how you made it. Then they can cut one back.
- **Another one** gives you as many extra snowflakes as you like. They don't count. **Today's snowflake** always brings you back.
- When you solve one, the large snowflakes falling through the film take its shape.

![A calendar with a snowflake for every solved day](docs/progress.jpg)

**My progress** shows a calendar with every day since your first one: the snowflake you cut and how many unfolds you needed. Above it are your days solved, your average and your days in a row. Below it are the lanterns you lit, the films you sent and the day your letter opens. It stays in your own browser, unless you join your friends.

The answer to a friend's snowflake is inside the link in code letters, so a determined person could work it out.

## Friends and the weekly leaderboard

![A board with five people and their points for the week](docs/friends.jpg)

**My progress** has a second page, **Friends**. You only need it if you want to compare your snowflakes with friends.

- **Join with a name** or **with Google.** A name works only in this browser, and it is lost when the browser is cleared. With Google you have the same results and friends on every device. You can start with a name and add Google later: your wish, results and friends come along.
- **Add a friend** gives you a link. You can send it to one person or to a whole group. Whoever opens it sees your name and has to say yes. You can have up to 50 friends.
- **Points.** One unfold gives 6 points. Every further unfold or hint gives one less, but a solved day always gives at least 1. The week goes from Monday to Sunday, and then it starts again. The same points mean the same place.
- **Friends see your name and your points for each day.** Nothing else.
- Either of you can end a friendship. Then the old link of the person who ended it stops working.
- **My account** is where you change your name, sign out, or press **Delete everything about me**.

The results come from each person's own browser, so somebody who knows computers could cheat. That is why there is no leaderboard for the whole world.

This page needs the database too. With `npm run dev` you see invented friends, and `#friend=aaaaaaaaaaaa` at the end of the address shows what a friend sees who opens your link.

## A film for someone

At the lantern post, press **Leave a light on** to make a version for someone. You can add their name, one line from you and your name, and choose who is walking (someone with long hair, or someone in a hood) and one of ten colours for the scarf. The lanterns you lit and the snowflake you cut go along. The film gives you a link to send.

Everything you type is stored in the link itself, after the `#`. That part of a link is never sent to a server. Anyone who has the link can read it.

## A letter to yourself

![A letter that opens after a year](docs/letter.jpg)

At the sunrise you can write yourself a letter, up to 500 characters long. It stays closed until the next New Year's Eve. On that day the film has a different line, and your letter opens after it. The lanterns you lit when you wrote it shine in the valley again.

The letter is inside its own link, after the `#`, so it never reaches the server. Keep the link, send it to yourself, or put it in your calendar. Your browser remembers it too, but browsers can clear what a site has saved, so don't count on that for a whole year.

- You can change a letter once after you close it. The new letter has a new link, and the old link still holds the old letter.
- The date is a promise, not a lock. The site won't open a letter early. But anyone who has the link and knows computers can work out what it says.
- If you choose Google Calendar, Google gets the link like everything else in your calendar.
- Letters point to the address where they were written. If the site moves to another address, the old links stop working.

## The wishing trees

![A tree full of lights, and more glowing trees behind it](docs/wishes.jpg)

An old tree stands on the hill. Every light on it is somebody's wish. Tap a light to read the wish and hear its tune.

- **The tree grows with every wish.** It is full at 54. After that, the newest 54 wishes hang on the big tree in front, and the older ones on trees further back. Tap a tree in the distance, or use **Older** and **Newer**, to walk there.
- **Everybody can read every wish**, without an account. **Read them all** lists all of them, and you can search for a name.
- **One wish for each person.** A name is enough. You can change your wish or take it down at any time.
- **Every name has a tune.** The letters of a name become six notes, and the same name always sounds the same. You can also tap your own, and take back a wrong note.
- **Only five different notes.** They are F, G, A, C and D, a pentatonic scale like the black keys of a piano. Any of them sound good together, so the tunes of many strangers can become one song.
- **Play our song** plays the newest 24 tunes of a tree one after another.
- Web addresses, emails, phone numbers and rude words are refused. Three reports hide a wish until it has been looked at.

The wishes live in a small database. As long as it isn't connected, the tree stands without lights, and the valley is for lanterns and fireworks. With `npm run dev` you see invented sample wishes, and `?wishes=700` shows a whole forest.

## Connect the database

You need this for real wishes, for friends and for your private page. A free [Supabase](https://supabase.com) project is enough.

1. Make a new project on Supabase. Choose a region near your visitors, and leave **Enable Data API** on.
2. Open **SQL Editor**, paste all of [supabase/schema.sql](supabase/schema.sql), and press **Run**. You can run it again later without losing anything.
3. Open **Authentication**, then **Sign In / Providers**, and switch on **Allow anonymous sign-ins**. Somebody who hangs a wish or joins with a name gets a sign-in without an email, so they can come back to it later.
4. In **Authentication**, open **Rate Limits** and raise the anonymous sign-ins from 30 to 150 an hour. The limit counts everybody behind one internet address, for example a whole school.
5. In **Authentication**, open **Users**, press **Add user**, and make an account for yourself with your email and a good password. Then go back to the SQL Editor and run this with your email:

   ```sql
   insert into snow.keepers select id from auth.users where email = lower('YOUR EMAIL') on conflict do nothing;
   select count(*) as keepers from snow.keepers;
   ```

   It shows 1 when it worked.
6. Copy two values: the **Project URL**, and the **publishable key** (it begins with `sb_publishable_`). In Vercel, open your project, then **Environment Variables**, and add them as `VITE_SUPABASE_URL` and `VITE_SUPABASE_KEY`. Then open **Deployments** and choose **Redeploy** for the newest one.
7. In Supabase, open **Authentication**, then **URL Configuration**. Set **Site URL** to the address of your site, for example `https://your-site.vercel.app/`, and add the same address to **Redirect URLs**.

Both values from step 6 may be public. The **secret key** may not: never put it in Vercel, in this project or in a message.

Supabase pauses free projects that are hardly used for about a week, and writes you an email before. You can start them again in the dashboard. Until then the film works, but without wishes and friends.

To try the real database on your own computer, write the same two lines into a file called `.env.local`. Git leaves that file out. Signing in with Google there also needs `http://localhost:5173/**` in **Redirect URLs**.

## Sign in with Google

You can leave this out. Without it, people join with a name, and the Google button doesn't show. It is free and takes one visit to Google and one to Supabase. Menu names can change a little over time.

1. In Supabase, open **Authentication**, then **Sign In / Providers**, then **Google**. Copy the **Callback URL** you see there and leave the page open. It ends with `/auth/v1/callback`.
2. Open the [Google Auth Platform](https://console.cloud.google.com/auth/overview), make a new project and press **Get started**. The app name is `First Snow`, and the audience is **External**.
3. Google asks for a **user support email** and shows it to everybody who signs in. If you don't want to show your own, use a second Google account for all of these steps, or make a [Google Group](https://groups.google.com) and choose its address. The **contact information** is only for messages from Google to you.
4. Under **Branding**, add the address of your site as the home page, and the same address with `privacy.html` at the end as the privacy policy.
5. Under **Clients**, press **Create client** and choose **Web application**.
   - **Authorized JavaScript origins:** the address of your site without a slash at the end, for example `https://your-site.vercel.app`.
   - **Authorized redirect URIs:** the callback URL from step 1.
6. Google shows a **client ID** and a **client secret**. Paste both into the open Supabase page, switch Google on and save. Google shows the whole secret only once. It belongs only in Supabase: never put it in Vercel, in this project or in a message.
7. Under **Audience**, press **Publish app**. The site only asks for the name and email of an account, and Google doesn't have to check a site for that.

Then open your site, go to **My progress** and **Friends**, and sign in. A change at Google can take from a few minutes to a few hours to work.

Google's window shows the address of your Supabase project instead of "First Snow" until Google has [checked your brand](https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification). Signing in works without that. Google also refuses to open inside some apps, such as Instagram. There the site asks people to open it in a normal browser.

## Your private page

Open `/keeper.html` on your site and sign in with the account from step 5. You see how many people came each day, saw the film, solved the snowflake, sent a film and so on, everybody who joined, and everybody who hung a wish. You can hide or delete a wish, and block or delete a person.

The list of who joined shows the name, the day, how many snowflakes they solved, and whether they use Google. The email addresses of people who use Google aren't on this page. They are in Supabase, under **Authentication** and **Users**, so treat them with care.

The numbers don't say who somebody was. Each thing counts once a day for each browser, so somebody with a phone and a laptop counts as two. Nothing from a personal link or a letter is ever sent. [privacy.html](privacy.html) explains this to visitors.

## Run it

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
npm run dev
```

Open the address it prints. While the film plays, the space bar pauses it, the left and right arrows go 10 seconds back or forward, and the line at the bottom goes to any second. These buttons fade away after three seconds and come back when you move the mouse or tap. To freeze the film at one moment while you work, add the second to the address, for example `?t=28`. Use `?end` to start at the end. Links made while you work point to your own computer, so make the ones you want to send on the live site.

`npm run build` puts the finished site in `dist`.

## How it works

- **Trees** are painted once with canvas brush strokes. The colours in that painting are instructions (snow, brightness, direction), so a shader can light each branch from the lantern or the sun.
- **Light** comes from one moving lamp. It falls off with distance, warms the nearby snow, and throws long trunk shadows across the ground.
- **The walker** is drawn again for every frame, with the steps, coat and scarf moving together. There are two to choose from, and the small pictures in the form are drawn by the same code. Each boot stays where it lands, leaves its own print and makes its own sound.
- **The small lights** (the twelve months, the lanterns you light and the fireworks) are points moved by shaders.
- **The sunrise** is a single shader: ridgelines, clouds, mist and the sun, all from layered noise.
- **The painted look** comes from a Kuwahara filter, which turns fine detail into soft strokes. Glow, sun rays, colour and film grain go on top.
- **The snowflakes** are checked before anyone sees them: the paper has to hold together in one piece, and every cut has to be visible. Answers are compared by how they look, so a different way to the same snowflake also counts.
- **Sound** uses the Web Audio API: wind and footsteps from noise, and a small score for piano, strings and bells. The footsteps have the measured shape of real steps in snow, but the sound itself is made in code. Every lantern in the valley rings a small glass bell at the moment it lights up, from the side where you see it. After the film, the lanterns play five notes that always sound good together.
- **Speed:** picture quality steps down by itself on slower devices, and movement is calmer for people who have reduced motion switched on.

## Files

```
src/
├── text.js          every word on the screen, the credit and the links
├── timeline.js      when each shot starts and how the camera moves
├── main.js          plays the film, and takes the visitor from place to place
├── journey.js       the walk after the film: the lanterns at the bottom, and the shared words and buttons
├── personal.js      reads and builds personal links
├── share.js         the form that makes a link
├── walkers.js       choosing who walks
├── flake.js         the rules of the snowflake puzzle, the daily one, and snowflakes in links
├── paper.js         draws the paper: folded, unfolding, falling apart, and as a picture
├── cut.js           the puzzle screen
├── progress.js      My progress: the calendar, the numbers, and what you did on the walk
├── friends.js       the Friends page: joining, the week, friend links, your account
├── account.js       who you are, and sending and fetching results
├── way.js           keeps a personal link safe while you sign in with Google
├── letter.js        the letter to yourself: writing, closing, calendars, reading
├── tree.js          the wishing trees: reading, hanging a wish, walking from tree to tree, the list
├── song.js          turns names into tunes, and tunes into one song
├── wishes.js        loads and saves wishes
├── base.js          the way to the database, and the counting
├── keeper.js        your private page
├── pages.css        the look of the private page and the privacy page
├── samples.js       invented wishes and friends for your own computer only
├── valley.js        lanterns and fireworks after the film
├── world.js         the shape of the land and the path
├── paint.js         tree painting
├── post.js          the film look, step by step
├── scenes/          forest, lantern (with the walker and the post), small lights, snowflakes, sunrise, wishing trees
├── shaders/         shared light and mist, final film look
└── audio/           wind, footsteps and music (sound.js), and the shape of a step in snow (snow.js)
supabase/schema.sql  the database: what is kept, and who may do what
```

## Credits

Concept, direction and code: [Ramneek Kaur](https://github.com/ramneekkaur) · [LinkedIn](https://www.linkedin.com/in/ramneek-kaur-31734a189/)
Made with Three.js, GLSL, the Web Audio API, Vite and Supabase.
The shape of the footsteps was measured from [4 dry snow steps](https://opengameart.org/content/4-dry-snow-steps) by Iwan "qubodup" Gabovitch, CC0.
Lettering: [Spectral](https://fonts.google.com/specimen/Spectral) by Production Type, SIL Open Font License.
