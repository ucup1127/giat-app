import React from "react";

export function CommunityIllustration({
  className = "w-full max-w-[360px] h-auto",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 380 250"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Floating minimal line accents */}
      <circle cx="52" cy="58" r="4" stroke="#FB923C" strokeWidth="2.5" />
      <path
        d="M326 42V54M320 48H332"
        stroke="#FB923C"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M126 30L128.5 36L135 38.5L128.5 41L126 47L123.5 41L117 38.5L123.5 36L126 30Z"
        fill="#F97316"
      />

      {/* === LEFT FRIEND (Wavy Hair, Warm Slate Line + Orange Band) === */}
      <g className="fill-slate-900 dark:fill-zinc-900">
        {/* Solid filled hair behind head */}
        <path
          d="M52 132C50 105 68 88 90 88C112 88 128 106 126 134C125 148 119 156 112 162H64C57 155 53 145 52 132Z"
          fill="#F97316"
        />
        {/* Shoulders / Tee */}
        <path
          d="M38 250C42 204 62 184 82 180H98C118 184 134 204 140 250"
          stroke="#F8FAFC"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Neck */}
        <path
          d="M80 162V182C80 186 98 186 98 182V162"
          stroke="#F8FAFC"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Collar */}
        <path
          d="M78 182C84 190 95 190 101 182"
          stroke="#F8FAFC"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {/* Left Ear */}
        <path
          d="M64 134C56 134 55 148 64 149"
          stroke="#F8FAFC"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        {/* Head */}
        <path
          d="M64 126C64 114 75 104 90 104C105 104 115 116 115 134C115 153 104 164 89 164C74 164 64 152 64 134V126Z"
          stroke="#F8FAFC"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Bangs curve */}
        <path
          d="M62 124C74 126 88 120 96 110C103 118 110 123 117 124C117 104 105 90 89 90C71 90 60 104 62 124Z"
          fill="#F97316"
        />
        {/* Eyes & Smile */}
        <line x1="81" y1="133" x2="81" y2="138" stroke="#F8FAFC" strokeWidth="3.4" strokeLinecap="round" />
        <line x1="99" y1="133" x2="99" y2="138" stroke="#F8FAFC" strokeWidth="3.4" strokeLinecap="round" />
        <path d="M84 147C87 151 93 151 96 147" stroke="#F8FAFC" strokeWidth="3" strokeLinecap="round" />
      </g>

      {/* === RIGHT FRIEND (Curly Capless Friend) === */}
      <g className="fill-slate-900 dark:fill-zinc-900">
        {/* Solid filled hair */}
        <path
          d="M254 124C254 98 273 84 295 84C317 84 334 100 331 128C329 144 320 156 314 160H268C259 152 254 139 254 124Z"
          fill="#FB923C"
        />
        {/* Shoulders / Tee */}
        <path
          d="M242 250C246 202 266 184 286 180H304C324 184 344 202 350 250"
          stroke="#F8FAFC"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Neck */}
        <path
          d="M286 162V182C286 186 303 186 303 182V162"
          stroke="#F8FAFC"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Collar */}
        <path
          d="M284 182C290 190 301 190 306 182"
          stroke="#F8FAFC"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {/* Right Ear */}
        <path
          d="M320 134C329 134 329 148 319 149"
          stroke="#F8FAFC"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        {/* Head */}
        <path
          d="M269 128C269 112 280 102 295 102C310 102 320 114 320 133C320 152 309 164 294 164C279 164 269 152 269 133V128Z"
          stroke="#F8FAFC"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Hair puff overlay */}
        <path
          d="M266 118C276 122 288 119 296 113C305 119 314 121 322 119C322 100 310 88 294 88C277 88 265 100 266 118Z"
          fill="#FB923C"
        />
        {/* Eyes & Smile */}
        <line x1="286" y1="133" x2="286" y2="138" stroke="#F8FAFC" strokeWidth="3.4" strokeLinecap="round" />
        <line x1="304" y1="133" x2="304" y2="138" stroke="#F8FAFC" strokeWidth="3.4" strokeLinecap="round" />
        <path d="M289 147C292 151 298 151 301 147" stroke="#F8FAFC" strokeWidth="3" strokeLinecap="round" />
      </g>

      {/* === CENTER HERO CHARACTER (Exact Monoline Cap Style!) === */}
      <g className="fill-slate-900 dark:fill-zinc-900">
        {/* Shoulders / T-Shirt */}
        <path
          d="M118 250C125 196 150 172 178 166H206C236 172 258 196 266 250"
          stroke="#F8FAFC"
          strokeWidth="3.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Sleeve Lines */}
        <path d="M138 250L154 218" stroke="#F8FAFC" strokeWidth="3.4" strokeLinecap="round" />
        <path d="M244 250L231 218" stroke="#F8FAFC" strokeWidth="3.4" strokeLinecap="round" />
        {/* Neck */}
        <path
          d="M177 146V170C177 175 207 175 207 170V146"
          stroke="#F8FAFC"
          strokeWidth="3.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Collar */}
        <path
          d="M174 169C182 181 203 181 211 169"
          stroke="#F8FAFC"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        {/* Left Ear */}
        <path
          d="M158 112C145 112 144 134 159 135"
          stroke="#F8FAFC"
          strokeWidth="3.8"
          strokeLinecap="round"
        />
        {/* Right Ear */}
        <path
          d="M225 112C239 112 240 134 224 135"
          stroke="#F8FAFC"
          strokeWidth="3.8"
          strokeLinecap="round"
        />
        {/* Inner Ear Detail */}
        <path d="M228 122L233 125" stroke="#F8FAFC" strokeWidth="3" strokeLinecap="round" />
        {/* Face Contour */}
        <path
          d="M156 106C156 84 172 72 192 72C212 72 228 86 228 110C228 136 213 151 192 151C170 151 156 136 156 112V106Z"
          stroke="#F8FAFC"
          strokeWidth="3.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Cute Eyes & Smile */}
        <line x1="181" y1="112" x2="181" y2="119" stroke="#F8FAFC" strokeWidth="4.2" strokeLinecap="round" />
        <line x1="205" y1="112" x2="205" y2="119" stroke="#F8FAFC" strokeWidth="4.2" strokeLinecap="round" />
        <path d="M186 130C190 135 198 135 202 130" stroke="#F8FAFC" strokeWidth="3.6" strokeLinecap="round" />

        {/* Filled Cap Top Button */}
        <circle cx="218" cy="48" r="7.5" fill="#F97316" />
        {/* Baseball Cap Dome (Solid Terracotta Orange!) */}
        <path
          d="M154 88C152 62 172 44 198 44C224 44 240 64 236 96C235 104 228 112 220 116C216 110 218 98 214 92L154 88Z"
          fill="#F97316"
        />
        {/* Cap Highlight Dash */}
        <line x1="184" y1="64" x2="200" y2="66" stroke="#FFF7ED" strokeWidth="3.6" strokeLinecap="round" />
        {/* Scalloped Bangs under Cap */}
        <path
          d="M148 87C148 97 160 100 166 94C172 100 183 100 190 94C196 100 208 99 213 92"
          fill="#F97316"
        />
        {/* Cap Brim pointing Left */}
        <path
          d="M126 83C123 76 134 70 152 75L210 91"
          fill="#F97316"
        />
        <path
          d="M126 83C123 76 134 70 152 75L210 91"
          stroke="#FFF7ED"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
