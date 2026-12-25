import { HOME_PIECES } from "@/lib/home-atelier-data";

export function PiecePrice({ pieceKey }: { pieceKey: string }) {
  const piece = HOME_PIECES[pieceKey];
  return (
    <>
      Rs. {piece.p}
      {piece.w ? (
        <>
          {" "}
          <s>Rs. {piece.w}</s>
        </>
      ) : null}
    </>
  );
}
