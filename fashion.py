"""Local zero-shot garment classification. No image or user data leaves the Mac."""
from pathlib import Path
import json, sys
import numpy as np
import onnxruntime as ort
from PIL import Image, ImageOps

ort.disable_telemetry_events()
root=Path(__file__).resolve().parent/'.env.vision/models'
styles={
 'Zip-up hoodie':'zip-up hoodie with a full front zipper and kangaroo pockets',
 'Pullover hoodie':'pullover hoodie with a kangaroo pocket and no zipper',
 'Quarter-zip':'quarter zip pullover fleece with a high collar',
 'Sweatshirt':'crew neck sweatshirt without a hood',
 'Overshirt':'casual button up flannel overshirt with chest pockets',
 'Bomber jacket':'bomber jacket with a ribbed baseball collar',
 'Work jacket':'canvas work jacket with a pointed collar and zipper',
 'Jacket':'outdoor jacket or coat',
 'Rugby polo':'long sleeve rugby polo shirt with collar',
 'Tee':'short sleeved t-shirt',
 'Shirt':'formal button down dress shirt',
 'Sweater':'knitted sweater','Jeans':'denim jeans','Trousers':'trousers or chinos',
 'Shorts':'shorts','Sneakers':'sneakers','Cap':'baseball cap','Beanie':'knit beanie',
 'Dress':'dress','Skirt':'skirt','Bag':'handbag'
}

def encode(name,key,batch):
    opt=ort.SessionOptions()
    opt.intra_op_num_threads=3
    model=ort.InferenceSession(str(root/(name+'_model_quantized.onnx')),opt,providers=['CPUExecutionProvider'])
    vectors=model.run(None,{key:batch})[0]
    return vectors/np.linalg.norm(vectors,axis=1,keepdims=True)

def prepare():
    from tokenizers import Tokenizer
    tokenizer=Tokenizer.from_file(str(root/'tokenizer.json'))
    tokenizer.enable_padding(pad_id=49407)
    prompts=[p+d for k,d in styles.items() for p,d in [('a photo of a ',k.lower()),('a product photo of a ',d),('a person wearing a ',d)]]
    ids=np.array([x.ids for x in tokenizer.encode_batch(prompts)],dtype=np.int64)
    vectors=encode('text','input_ids',ids).reshape(len(styles),-1,512).mean(axis=1)
    np.save(root/'styles.npy',vectors/np.linalg.norm(vectors,axis=1,keepdims=True))

def classify(path):
    image=Image.open(path).convert('RGBA')
    bg=Image.new('RGB',image.size,'white')
    bg.paste(image,mask=image.getchannel('A'))
    # Ignore narrow hanger hooks above the shoulders. Keep a small margin.
    widths=(np.asarray(image.getchannel('A'))>128).mean(axis=1)
    rows=np.flatnonzero(widths>.35)
    start=max(0,int(rows[0]-.05*bg.width)) if rows.size else 0
    trimmed=bg.crop((0,start,bg.width,bg.height))
    pixels=np.array(ImageOps.fit(trimmed,(224,224)),dtype=np.float32)/255
    pixels=(pixels-[.48145466,.4578275,.40821073])/[.26862954,.26130258,.27577711]
    embedding=encode('vision','pixel_values',pixels.transpose(2,0,1)[None].astype(np.float32))
    scores=np.load(root/'styles.npy')@embedding[0]
    # A short sleeve ends above the hem. Only use this clue on cutouts
    # where the silhouette is wide at the chest and narrow below it.
    bands=[band.mean() for band in np.array_split(widths[start:],10) if band.size]
    if len(bands)==10 and list(styles)[scores.argmax()] in (
            'Shirt','Pullover hoodie','Zip-up hoodie','Quarter-zip','Sweatshirt','Rugby polo','Sweater'):
        chest=max(bands[2:6])
        waist=max(bands[7:9])
        if chest>.82 and .4<waist<chest*.84 and bands[0]<.75:
            scores[list(styles).index('Tee')]+=.045
    return [list(styles)[i] for i in np.argsort(-scores)[:3]]

if __name__=='__main__':
    if sys.argv[1]=='--prepare':prepare()
    else:print(json.dumps(classify(sys.argv[1])))
