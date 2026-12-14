export function InputField(props){
    const {
        type,
        label,
        inputRef,
        placeholder,
        value,
        onChange,
        error,
        textColor,
        required = true
    } = props

    return(
        <>
        <label htmlFor={label} className={`text-${textColor}  text-sm `}>{label}</label>
        <input
            type={type}
            id={label}
            ref={inputRef}
            placeholder={placeholder}
            required={required}
            value={value}
            onChange={onChange}
            className={`border border-black/50 rounded-lg px-4 py-2 w-full bg-white mt-1 text-sm focus:outline-none focus:ring-2 focus:ring-[#9e6d3b]/40 focus:border-[#9e6d3b] transition-all`}
        />
        <label htmlFor={label} className="text-red-700 text-xs mb-3">{error}</label>
        </>
    )
}

export function SelectField(props){
    return(
        <>
        <label htmlFor={props.label} className={`text-${props.textColor}  text-sm `}>{props.label}</label>
            <select
                name={props.label}
                id={props.label}
                className={`border border-black/50 rounded-lg px-4 py-2 w-full bg-white mt-1 text-sm focus:outline-none focus:ring-2 focus:ring-[#9e6d3b]/40 focus:border-[#9e6d3b] transition-all`}
            >
                {Object.values(props.optionValue).map((value) => (
                    <option key={value} value={value}>{value}</option>
                ))}
            </select>
        </>
    )
}

export function CheckboxField(props){
    return(
        <div className="flex flex-row">
            <input type="checkbox" value={props.value} onChange={props.onChange} id={props.label} />
            <label htmlFor={props.label} className="text-white">{props.label}</label>
        </div>
    )
}

export function TextAreaField(props){
    return (
        <>
            <label htmlFor={props.label} className={`text-${props.textColor}  text-sm `}>{props.label}</label>
            <textarea
                name={props.label}
                id={props.label}
                placeholder={props.placeholder}
                required={props.required ?? true}
                value={props.value}
                onChange={props.onChange}
                className={`border border-black rounded-lg px-4 py-2 w-full bg-white mt-1 text-sm focus:outline-none focus:ring-2 focus:ring-[#9e6d3b]/40 focus:border-[#9e6d3b] transition-all`}
            >
                {props.value}
            </textarea>
        </>
    )
}