package gzip

import (
	"compress/gzip"
	"io"
)

func CompressWriter(dataOut io.Writer) io.WriteCloser {
	return gzip.NewWriter(dataOut)
}

func DecompressReader(data io.Reader) (io.ReadCloser, error) {
	rdr, err := gzip.NewReader(data)
	if err != nil {
		return nil, err
	}

	return rdr, nil
}
