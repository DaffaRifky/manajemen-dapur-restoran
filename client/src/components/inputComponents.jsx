export function InputField(props){
    return(
        <>
        <label htmlFor={props.label} className={`text-${props.textColor}  text-sm `}>{props.label}</label>
        <input
            type={props.type}
            id={props.label}
            placeholder={props.placeholder}
            required
            value={props.value}
            onChange={props.onChange}
            className={`border border-black/50 rounded-lg px-4 py-2 w-full bg-white mt-1 text-sm focus:outline-none focus:ring-2 focus:ring-[#9e6d3b]/40 focus:border-[#9e6d3b] transition-all`}
        />
        <label htmlFor={props.label} className="text-red-700 text-xs mb-3">{props.error}</label>
        </>
    )
}

export function SelectField(props){
    return(
        <div className="flex flex-row">
            <label htmlFor={props.label} className="text-white">{props.label}</label>
            <select name="" id={props.label}>
                {Object.values(props.optionValue).map((value) => (
                    <option key={value} value={value}>{value}</option>
                ))}
            </select>
        </div>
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
                required
                value={props.value}
                onChange={props.onChange}
                className={`border border-black rounded-lg px-4 py-2 w-full bg-white mt-1 text-sm focus:outline-none focus:ring-2 focus:ring-[#9e6d3b]/40 focus:border-[#9e6d3b] transition-all`}
            >
                {props.value}
            </textarea>
        </>
    )
}