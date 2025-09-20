import { Byte } from '../../api/io/Byte';



/**战斗参数属性枚举*/
export const enum E_BattleFightParam {
	/**是否暴击*/
	IS_CRIT,
	/**枚举数量*/
	EnumCount
}


/**战斗参数*/
export class BattleFightParam {
	/**缓存池*/
	private static POOL: BattleFightParam[] = [];

	/**创建入口*/
	public static create(json?: string): BattleFightParam {
		const c = this.POOL.pop() || new BattleFightParam();
		c._destroyed = false;
		c.resetProperty();
		if (json) {
			c.parse(json);
		}
		return c;
	}


	/**已释放*/
	protected _destroyed = false;
	/**是否暴击*/
	protected _isCrit: boolean;


	/**构建函数-私有，防止外部创建*/
	private constructor() {
	}


	/**释放*/
	public destroy(): void {
		if (this._destroyed) {
			return;
		}
		this._destroyed = true;
		this.resetProperty(true);
		if (BattleFightParam.POOL.indexOf(this) === -1) {
			BattleFightParam.POOL.push(this);
		}
	}

	/**是否暴击*/
	public get isCrit() {
		return this._isCrit;
	}


	/**是否暴击*/
	public set isCrit(v: boolean) {
		this._isCrit = v;
	}



	/**通过枚举获取值*/
	public getV(k: E_BattleFightParam): any {
		switch (k) {
			case E_BattleFightParam.IS_CRIT: return this._isCrit;
			default: return null;
		}
	}


	/**通过枚举设置值*/
	public setV(k: E_BattleFightParam, v: any): void {
		switch (k) {
			case E_BattleFightParam.IS_CRIT: this._isCrit = v; break;
			default: break;
		}
	}


	/**初始化*/
	public resetProperty(fromDestroy = false): void {
		//是否暴击
		this._isCrit = false;
	}


	/**序列化*/
	public stringify(toString: boolean): string | any {
		const json: any = {};
		if (this._isCrit) {
			json.isCrit = this._isCrit;
		}

		return toString ? JSON.stringify(json) : json;
	}


	/**反序列化*/
	public parse(jsonv: string | any): this {
		this.resetProperty();
		if (!jsonv) {
			return this;
		}
		const json = typeof (jsonv) === 'string' ? JSON.parse(jsonv) : jsonv;
		if (json.isCrit) {
			this._isCrit = json.isCrit;
		}
		return this;
	}


	/**序列化-二进制*/
	public toBytes(byte: Byte): void {
		if (!byte) {
			return;
		}
		byte.writeBool(this._isCrit);
	}


	/**反序列化-二进制*/
	public fromBytes(byte: Byte): this {
		this.resetProperty();
		if (!byte) {
			return;
		}
		this._isCrit = byte.readBool();
		return this;
	}


	/**克隆*/
	public clone(): BattleFightParam {
		const byte = Byte.createFromPool();
		this.toBytes(byte);
		byte.pos = 0;
		const clonev = BattleFightParam.create().fromBytes(byte);
		Byte.recoverToPool(byte);
		return clonev;
	}


	/**比对不一致结果*/
	public getCompareInfo(other: BattleFightParam): string {
		if (!other) {
			return null;
		}

		const updates: any[] = [];

		if (this._isCrit !== other._isCrit) {
			updates.push(E_BattleFightParam.IS_CRIT, this._isCrit);
		}

		const jsonv = updates.length === 0 ? null : JSON.stringify(updates);
		return jsonv;
	}

}
