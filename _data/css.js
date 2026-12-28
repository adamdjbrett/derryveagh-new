import * as sass from "sass";

export default () => sass.compile("src/_sass/main.scss", { style: "compressed", logger: sass.Logger.silent }).css;
