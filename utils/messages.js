// Native Intl replacement for moment().format("LT") — saves 65 KB from the bundle
const timeFormatter = new Intl.DateTimeFormat("en", { timeStyle: "short" });

function messageFormat(username, text) {
    return {
        username,
        text,
        time: timeFormatter.format(new Date())
    };
}

export default messageFormat;