import { Byte } from '../../api/io/Byte';



/**军团属性枚举*/
export const enum E_Legion {
	/**军团ID*/
	LEGION_ID,
	/**军团名*/
	LEGION_NAME,
	/**枚举数量*/
	EnumCount
}


/**军团*/
export class Legion {
	/**缓存池*/
	private static POOL: Legion[] = [];

	/**创建入口*/
	public static create(json?: string): Legion {
		const c = this.POOL.pop() || new Legion();
		c._destroyed = false;
		c.resetProperty();
		if (json) {
			c.parse(json);
		}
		return c;
	}


	/**已释放*/
	protected _destroyed = false;
	/**军团ID (uint32)*/
	protected _legionId: number;
	/**军团名*/
	protected _legionName: string;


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
		if (Legion.POOL.indexOf(this) === -1) {
			Legion.POOL.push(this);
		}
	}

	/**军团ID*/
	public get legionId() {
		return this._legionId;
	}


	/**军团ID*/
	public set legionId(v: number) {
		this._legionId = v;
	}


	/**军团名*/
	public get legionName() {
		return this._legionName;
	}


	/**军团名*/
	public set legionName(v: string) {
		this._legionName = v;
	}



	/**通过枚举获取值*/
	public getV(k: E_Legion): any {
		switch (k) {
			case E_Legion.LEGION_ID: return this._legionId;
			case E_Legion.LEGION_NAME: return this._legionName;
			default: return null;
		}
	}


	/**通过枚举设置值*/
	public setV(k: E_Legion, v: any): void {
		switch (k) {
			case E_Legion.LEGION_ID: this._legionId = v; break;
			case E_Legion.LEGION_NAME: this._legionName = v; break;
			default: break;
		}
	}


	/**初始化*/
	public resetProperty(fromDestroy = false): void {
		//军团ID
		this._legionId = 0;
		//军团名
		this._legionName = '';
	}


	/**序列化*/
	public stringify(toString: boolean): string | any {
		const json: any = {};
		if (this._legionId) {
			json.legionId = this._legionId;
		}
		if (this._legionName) {
			json.legionName = this._legionName;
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
		if (json.legionId) {
			this._legionId = json.legionId;
		}
		if (json.legionName) {
			this._legionName = json.legionName;
		}
		return this;
	}


	/**序列化-二进制*/
	public toBytes(byte: Byte): void {
		if (!byte) {
			return;
		}
		byte.writeUint32(this._legionId);
		byte.writeString(this._legionName);
	}


	/**反序列化-二进制*/
	public fromBytes(byte: Byte): this {
		this.resetProperty();
		if (!byte) {
			return;
		}
		this._legionId = byte.readUint32();
		this._legionName = byte.readString();
		return this;
	}


	/**克隆*/
	public clone(): Legion {
		const byte = Byte.createFromPool();
		this.toBytes(byte);
		byte.pos = 0;
		const clonev = Legion.create().fromBytes(byte);
		Byte.recoverToPool(byte);
		return clonev;
	}


	/**比对不一致结果*/
	public getCompareInfo(other: Legion): string {
		if (!other) {
			return null;
		}

		const updates: any[] = [];

		if (this._legionId !== other._legionId) {
			updates.push(E_Legion.LEGION_ID, this._legionId);
		}
		if (this._legionName !== other._legionName) {
			updates.push(E_Legion.LEGION_NAME, this._legionName);
		}

		const jsonv = updates.length === 0 ? null : JSON.stringify(updates);
		return jsonv;
	}

}
