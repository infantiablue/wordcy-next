# Major Prompts

## The Basic

Build me a web application (with mobile responsive layout) to help user to quikly save favorite quotes from books, and make their own personal collections that:

1. Explore: where users can find famous quotes (Use Goodreads API to import popular quotes from popular books) to save to personal collection

2. User Quotes:
   - User can create a quote from books (use Google API to search, support auto-complete, autofill fields such as: Author, Title, Book cover thumbnail)
   - User can view collection of books (there should be a responsive grid of book covers, think a creative way to design this page), which they save quotes, then click on each book to view its quotes.
   - User can view collection of quotes (there should be a responsive grid of quotes, think a creative way to design this page), each quote should have: book cover thumbnail, quote, author and buttons to delete or edit

3. User Profile:
   - The user can update avatar, and username (only once)
   - There should be a public link for user to share to public
   - User can share their profile page to public (there should be a grid of quotes, think a creative way to design this page)
   - User can choose one of Google Fonts to display quotes (specific Google Fonts could be configure in project settings)
   - There are simple statistics for users: how many books, how many quotes are displayed.
  
4. Create admin dashboard for admin to have overall information about the web app, only user with email [dangtruong@gmail.com](dangtruong@gmail.com) can access

5. Crawl quotes
   - In Admin section, implement a feature to let admin crawl quotes from 10 most read books on GoodReads by select category, for instance: [Business](https://www.goodreads.com/genres/most_read/business)]
   - The crawled quotes must contain title, author and book cover (which is uploaded to supabase)
   - There should be a report to let the admin know how many quotes are crawled
   - The admin can choose which categories to crawl (from Goodreads homepage)
   - Then, entirely rewrite the Explore section in user area to fetch the crawled quotes from Goodreads for user to explore and save to their personal collection.

## The crawler

I need a semi-auto crawler to fetch quotes from goodreads in Admin area. There should be a form allow admin  to input:

- Book title (optional)
- Author (optional)
- ISBN (optional)
- Image upload (optional)
- Goodreads link (must have)

The Goodreads link should be like this: https://www.goodreads.com/work/quotes/42871209-misbehaving-the-making-of-behavioral-economics
When admin press start crawling, the system will crawl: book title, author, book cover image (the image should be uploaded to supabase storage), quotes, then save to crawled_quotes table, create new books in database if necessary, but try to avoid duplication . After crawling, there should be a quick report about how many quotes are saved successfully.
If admin manually input any filed above, it should overwrite the crawled information.
Use supabase mcp for database operations.