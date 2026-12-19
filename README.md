This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

## Projects

Open [Sanity Studio](http://localhost:3000/studio), select **Project**, and publish changes to update the portfolio. Each project has its own details page. Use the project body to edit text, add images, and embed YouTube, Google Drive, or local videos. For a local video, add the MP4 to `public/videos`, select `local`, and enter its filename without `.mp4` as the video ID. Project lists use the main image as a thumbnail, or the first image in the project details if no main image is set.

The recovered Google Drive videos are served from `public/videos`; YouTube videos continue to use their existing embeds. The largest videos use Git LFS. Hosting videos with the site increases repository size and bandwidth usage, and deployment requires a platform that supports the files and Git LFS.

The reference import uses `scripts/import-reference-projects.ts`. Run `npx sanity exec scripts/import-reference-projects.ts --with-user-token` for a dry run, and add `-- --execute` to import. Existing imported documents are not overwritten on reruns.

Additional project pages use `scripts/import-extra-reference-projects.ts`. Provide an absolute `--snapshot-dir` outside the project, plus `--snapshot --download` to prepare a preview; rerun with `--execute` to import. The script refuses to overwrite existing projects. Unavailable source media is marked in the imported content, and projects with dates marked "Not specified" appear last.

The one-time `scripts/proofread-projects.ts` correction uses exact text matches and revision checks to avoid overwriting later edits. Run `npx sanity exec scripts/proofread-projects.ts --with-user-token` for a dry run, adding `-- --execute` to publish or `-- --verify` to check the published corrections. Applying it intentionally stops if the expected original text has already changed.

The AH UDS Flash Tool project is placed immediately after ABB HES 580 in project lists.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
