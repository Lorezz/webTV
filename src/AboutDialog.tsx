import type { RefObject } from "react";
import { Dialog } from "./Dialog";

const GITHUB_URL = "https://github.com/Lorezz/webTV";
const WEBSITE_URL = "https://lorezz.me";

export function AboutDialog({
  ref,
}: {
  ref: RefObject<HTMLDialogElement | null>;
}) {
  return (
    <Dialog ref={ref} title='About Web TV'>
      <div className='about'>
        <img src='/logo.png' alt='' width='72' height='72' />
        <p>
          Web TV is an open source project created by{" "}
          <a href={WEBSITE_URL} target='_blank' rel='noopener'>
            Lorezz
          </a>
          .
        </p>
      </div>
      <ul className='about-links'>
        <li>
          <a href='/config'>Edit channels and videos</a>
        </li>
        <li>
          Source code:{" "}
          <a href={GITHUB_URL} target='_blank' rel='noopener'>
            github.com/Lorezz/webTV
          </a>
        </li>
        <li>
          Website:{" "}
          <a href={WEBSITE_URL} target='_blank' rel='noopener'>
            lorezz.me
          </a>
        </li>
      </ul>
    </Dialog>
  );
}
