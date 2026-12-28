/** What a list holds under a name that may have come from outside. A name to which every object answers by itself, such as "constructor", is nothing here. */
export const own = (list, name) => list !== null && list !== undefined && Object.hasOwn(list, name) ? list[name] : undefined;
