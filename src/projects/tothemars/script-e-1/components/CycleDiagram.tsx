import { motion } from 'motion/react'

interface Props {
  visibleNodes?: number
  showLoop?: boolean
}

const nodes = [
  { label: '感知', cx: 160, cy: 40, color: '#5b8dad' },
  { label: '理解', cx: 280, cy: 110, color: '#c4956a' },
  { label: '学习', cx: 160, cy: 180, color: '#7a9a6d' },
  { label: '决策', cx: 40, cy: 110, color: '#b07a50' },
]

const arrowPaths = [
  'M 192 52 Q 240 60 268 90',
  'M 272 138 Q 240 170 192 178',
  'M 128 178 Q 80 170 52 138',
  'M 52 82 Q 80 52 128 42',
]

export default function CycleDiagram({
  visibleNodes = 0,
  showLoop = false,
}: Props) {
  return (
    <svg
      viewBox="0 0 320 220"
      className="se1__svg"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Nodes */}
      {nodes.map((node, i) =>
        i < visibleNodes ? (
          <motion.g
            key={node.label}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 16 }}
            style={{ transformOrigin: `${node.cx}px ${node.cy}px` }}
          >
            <circle
              cx={node.cx}
              cy={node.cy}
              r="30"
              fill="rgba(255,255,255,0.8)"
              stroke={node.color}
              strokeWidth="2.5"
            />
            <text
              x={node.cx}
              y={node.cy + 5}
              textAnchor="middle"
              fontSize="14"
              fontWeight="600"
              fill="#1a1a2e"
            >
              {node.label}
            </text>
          </motion.g>
        ) : null,
      )}

      {/* Connecting arrows */}
      {arrowPaths.map((d, i) =>
        i < visibleNodes - 1 ? (
          <motion.path
            key={`arrow-${i}`}
            d={d}
            stroke="#c4956a"
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
            markerEnd="url(#se1-arrowhead)"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.6, delay: 0.2, ease: 'easeOut' }}
          />
        ) : null,
      )}

      {/* Final closing arrow */}
      {showLoop && (
        <motion.path
          d={arrowPaths[3]}
          stroke="#c4956a"
          strokeWidth="2"
          strokeLinecap="round"
          fill="none"
          markerEnd="url(#se1-arrowhead)"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />
      )}

      {/* Arrowhead marker */}
      <defs>
        <marker
          id="se1-arrowhead"
          markerWidth="8"
          markerHeight="6"
          refX="8"
          refY="3"
          orient="auto"
        >
          <path d="M 0 0 L 8 3 L 0 6 Z" fill="#c4956a" />
        </marker>
      </defs>
    </svg>
  )
}
