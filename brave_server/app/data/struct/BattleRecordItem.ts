import { Byte } from '../../api/io/Byte';



/**战报内容属性枚举*/
export const enum E_BattleRecordItem {
	/**序号*/
	ID,
	/**类型*/
	BRI_TYPE,
	/**内容*/
	CONTENT,
	/**枚举数量*/
	EnumCount
}


/**战报内容*/
export class BattleRecordItem {
	/**缓存池*/
	private static POOL: BattleRecordItem[] = [];

	/**创建入口*/
	public static create(json?: string): BattleRecordItem {
		const c = this.POOL.pop() || new BattleRecordItem();
		c._destroyed = false;
		c.resetProperty();
		if (json) {
			c.parse(json);
		}
		return c;
	}


	/**已释放*/
	protected _destroyed = false;
	/**序号 (uint32)*/
	protected _id: number;
	/**类型 (uint16)*/
	protected _briType: number;
	/**内容*/
	protected _content: string;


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
		if (BattleRecordItem.POOL.indexOf(this) === -1) {
			BattleRecordItem.POOL.push(this);
		}
	}

	/**序号*/
	public get id() {
		return this._id;
	}


	/**序号*/
	public set id(v: number) {
		this._id = v;
	}


	/**类型*/
	public get briType() {
		return this._briType;
	}


	/**类型*/
	public set briType(v: number) {
		this._briType = v;
	}


	/**内容*/
	public get content() {
		return this._content;
	}


	/**内容*/
	public set content(v: string) {
		this._content = v;
	}



	/**通过枚举获取值*/
	public getV(k: E_BattleRecordItem): any {
		switch (k) {
			case E_BattleRecordItem.ID: return this._id;
			case E_BattleRecordItem.BRI_TYPE: return this._briType;
			case E_BattleRecordItem.CONTENT: return this._content;
			default: return null;
		}
	}


	/**通过枚举设置值*/
	public setV(k: E_BattleRecordItem, v: any): void {
		switch (k) {
			case E_BattleRecordItem.ID: this._id = v; break;
			case E_BattleRecordItem.BRI_TYPE: this._briType = v; break;
			case E_BattleRecordItem.CONTENT: this._content = v; break;
			default: break;
		}
	}


	/**初始化*/
	public resetProperty(fromDestroy = false): void {
		//序号
		this._id = 0;
		//类型
		this._briType = 0;
		//内容
		this._content = '';
	}


	/**序列化*/
	public stringify(toString: boolean): string | any {
		const json: any = {};
		if (this._id) {
			json.id = this._id;
		}
		if (this._briType) {
			json.briType = this._briType;
		}
		if (this._content) {
			json.content = this._content;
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
		if (json.id) {
			this._id = json.id;
		}
		if (json.briType) {
			this._briType = json.briType;
		}
		if (json.content) {
			this._content = json.content;
		}
		return this;
	}


	/**序列化-二进制*/
	public toBytes(byte: Byte): void {
		if (!byte) {
			return;
		}
		byte.writeUint32(this._id);
		byte.writeUint16(this._briType);
		byte.writeString(this._content);
	}


	/**反序列化-二进制*/
	public fromBytes(byte: Byte): this {
		this.resetProperty();
		if (!byte) {
			return;
		}
		this._id = byte.readUint32();
		this._briType = byte.readUint16();
		this._content = byte.readString();
		return this;
	}


	/**克隆*/
	public clone(): BattleRecordItem {
		const byte = Byte.createFromPool();
		this.toBytes(byte);
		byte.pos = 0;
		const clonev = BattleRecordItem.create().fromBytes(byte);
		Byte.recoverToPool(byte);
		return clonev;
	}


	/**比对不一致结果*/
	public getCompareInfo(other: BattleRecordItem): string {
		if (!other) {
			return null;
		}

		const updates: any[] = [];

		if (this._id !== other._id) {
			updates.push(E_BattleRecordItem.ID, this._id);
		}
		if (this._briType !== other._briType) {
			updates.push(E_BattleRecordItem.BRI_TYPE, this._briType);
		}
		if (this._content !== other._content) {
			updates.push(E_BattleRecordItem.CONTENT, this._content);
		}

		const jsonv = updates.length === 0 ? null : JSON.stringify(updates);
		return jsonv;
	}

}
