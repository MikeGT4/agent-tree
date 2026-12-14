// © 2026 Mike Pollow, Digitalroots. MIT-Lizenz.
import type { Elements } from 'claude-code'

import { introFrame } from './intro-model.ts'
import { LOGO_TITLE } from './logo.ts'
import type { IntroLook } from './intro-model.ts'

const GREETING_WHITE = '#F4F4FC'

type IntroUi = Pick<Elements['terminal'], 'Box' | 'Text' | 'Button'>

export function drawIntro(ui: IntroUi, width: number, height: number | undefined, ms: number, look: IntroLook, onSkip: () => void) {
  const { Box, Text, Button } = ui
  const frame = introFrame(width, height, ms, look)
  if (!frame) return undefined
  return (
    <Box key="intro" flexDirection="column" width={width}>
      {frame.rows.map((runs, i) => (
        <Box key={`intro-row:${i}`}>
          <Text>
            {runs.map((run, j) =>
              run.color ? (
                <Text key={`intro-run:${i}:${j}`} color={run.color}>
                  {run.text}
                </Text>
              ) : (
                run.text
              ),
            )}
          </Text>
        </Box>
      ))}
      <Text key="intro-gap"> </Text>
      <Text key="intro-title" bold color={LOGO_TITLE}>
        {frame.title || ' '}
      </Text>
      {frame.greeting === undefined ? null : frame.greeting.text ? (
        <Box key="intro-greeting-row" flexDirection="row" justifyContent="center" width={width}>
          <Box
            key="intro-greeting"
            borderStyle="round"
            borderColor={frame.greeting.lit ? frame.greeting.color : GREETING_WHITE}
            width={frame.greeting.width}
            paddingX={1}
          >
            <Text bold color={frame.greeting.lit ? frame.greeting.color : GREETING_WHITE}>
              {frame.greeting.text}
            </Text>
          </Box>
        </Box>
      ) : (
        <Box key="intro-greeting-room" height={3} />
      )}
      {frame.lines.map((line, i) => (
        <Text key={`intro-line:${i}`} color={look.palette.dim}>
          {line || ' '}
        </Text>
      ))}
      <Box key="intro-skip-row" flexDirection="row" justifyContent="center" width={width}>
        <Button key="intro:skip" plain dimColor label={frame.skip} onPress={onSkip} />
      </Box>
    </Box>
  )
}
