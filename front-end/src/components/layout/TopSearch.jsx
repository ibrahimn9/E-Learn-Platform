import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { IoSearchOutline } from "react-icons/io5";
import SearchInput from "../ui/SearchInput";

/**
 * The search box of the top bar: it opens the search page of the user's
 * area. Small screens get a link to that page instead.
 */
const TopSearch = ({ role, userId }) => {
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const page = `/${role}/${userId}/search`;

  const submit = (event) => {
    event.preventDefault();
    const q = text.trim();
    navigate(q ? `${page}?q=${encodeURIComponent(q)}` : page);
    setText("");
  };

  return (
    <>
      <form role="search" onSubmit={submit} className="hidden md:block w-64 lg:w-80">
        <SearchInput label="Search" value={text} onChange={setText} />
      </form>
      <Link
        to={page}
        aria-label="Search"
        className="md:hidden p-2 text-2xl text-primary rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-blueState"
      >
        <IoSearchOutline aria-hidden="true" />
      </Link>
    </>
  );
};

export default TopSearch;
