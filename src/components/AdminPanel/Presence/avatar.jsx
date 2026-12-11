// Color estable por nick para el avatar con la inicial.
const AVATAR_COLORS = [
  "from-[#f5d980] to-[#c9a84c]",
  "from-[#ff8a8a] to-[#c94c6a]",
  "from-[#8ad8ff] to-[#3f6fd6]",
  "from-[#a6f0b4] to-[#3fa66a]",
  "from-[#d9a6ff] to-[#7a4cc9]",
  "from-[#ffc38a] to-[#d6783f]",
  "from-[#8affe6] to-[#2fa6a0]",
];
const avatarColor = (nick = "") => {
  let h = 0;
  for (let i = 0; i < nick.length; i++) h = (h * 31 + nick.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
};

const Avatar = ({ nick, online, size = "w-9 h-9 text-sm" }) => (
  <span className="relative inline-flex shrink-0">
    <span className={`${size} rounded-full bg-gradient-to-br ${avatarColor(nick)} text-[#1a1a1f] font-black flex items-center justify-center shadow-md ring-2 ring-white/10`}>
      {(nick || "?").charAt(0).toUpperCase()}
    </span>
    {online !== undefined && (
      <span className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#1c1b22] ${online ? "bg-green-400" : "bg-zinc-500"}`} />
    )}
  </span>
);

export default Avatar;
