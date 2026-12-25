import { useRef } from 'react'

export default function OTPInput({ value, onChange, disabled }) {
  const inputs = useRef([])

  const setDigit = (index, digit) => {
    const next = value.split('')
    while (next.length < 6) next.push('')
    next[index] = digit
    onChange(next.join('').slice(0, 6))
  }

  const handleChange = (event, index) => {
    const digit = event.target.value.replace(/\D/g, '').slice(-1)
    setDigit(index, digit)
    if (digit && index < 5) inputs.current[index + 1]?.focus()
  }

  const handleKeyDown = (event, index) => {
    if (event.key === 'Backspace' && !value[index] && index > 0) {
      inputs.current[index - 1]?.focus()
    }
  }

  const handlePaste = (event) => {
    event.preventDefault()
    const digits = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    onChange(digits.padEnd(6, ''))
    inputs.current[Math.min(digits.length, 5)]?.focus()
  }

  return (
    <div className="otp-container" onPaste={handlePaste}>
      {Array.from({ length: 6 }).map((_, index) => (
        <input
          key={index}
          ref={(element) => { inputs.current[index] = element }}
          className="otp-input"
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={value[index] || ''}
          onChange={(event) => handleChange(event, index)}
          onKeyDown={(event) => handleKeyDown(event, index)}
          disabled={disabled}
          aria-label={`Digit ${index + 1}`}
        />
      ))}
    </div>
  )
}
