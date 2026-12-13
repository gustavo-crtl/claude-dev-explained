import { formatDate } from "@/lib/format";

type Comment = { id: string; body: string; created_at: string };

// Comments are plain text: React escapes them.
export function CommentList({ comments }: { comments: Comment[] }) {
  return (
    <ul>
      {comments.map((comment) => (
        <li key={comment.id}>
          <p>{comment.body}</p>
          <small>{formatDate(comment.created_at)}</small>
        </li>
      ))}
    </ul>
  );
}
