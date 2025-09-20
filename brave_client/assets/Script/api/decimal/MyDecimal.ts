import Decimal from "decimal.js";

export abstract class MyDecimal {

    public static readonly ZERO = new Decimal(0);
    public static readonly ONE = new Decimal(1);
    public static readonly Second = new Decimal(1000);

}